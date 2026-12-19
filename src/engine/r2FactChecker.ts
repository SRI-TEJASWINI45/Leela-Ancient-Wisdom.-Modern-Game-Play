// R2: Fact-checked item generation + audit. Never depends on network — Gemini is
// used when VITE_MITRA_AI_MODEL + VITE_GEMINI_API_KEY are set, deterministic
// offline generator otherwise, and every item is re-grounded against the source.

export interface FactCheckItem {
  id: string;
  question: string;
  options: string[];
  answer: string;
  citation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface VerifyResult {
  accepted: boolean;
  reason: string;
  score: number;
}

export interface BatchAudit {
  total: number;
  accepted: number;
  rejected: number;
  rejectionRate: number;
  items: FactCheckItem[];
  logCsv: string;
}

const MODEL = import.meta.env.VITE_MITRA_AI_MODEL as string | undefined;
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

export function isGeminiConfigured(): boolean {
  return Boolean(MODEL && API_KEY);
}

// ---------- Deterministic offline generator ----------

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Sentence {
  text: string;
  year: string | null;
  yearIndex: number;
  subject: string;
}

function parseSentences(sourceText: string): Sentence[] {
  return sourceText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10)
    .map((text) => {
      const yearMatch = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
      const year = yearMatch ? yearMatch[0] : null;
      const yearIndex = yearMatch && yearMatch.index !== undefined ? yearMatch.index : -1;
      const words = text.replace(/[.,;:!?]/g, '').split(/\s+/);
      const subject = words.slice(0, Math.min(3, words.length)).join(' ');
      return { text, year, yearIndex, subject };
    });
}

function extractSubject(sentence: string, exclude: string[]): string | null {
  const stop = new Set([
    'the', 'a', 'an', 'in', 'on', 'by', 'to', 'for', 'of', 'and', 'it', 'its',
    'was', 'were', 'used', 'established', 'this', 'that', 'with', 'from', 'at',
    ...exclude,
  ]);
  const words = sentence.replace(/[.,;:!?]/g, '').split(/\s+/);
  for (const w of words) {
    if (w.length > 3 && !stop.has(w.toLowerCase())) return w;
  }
  return null;
}

function buildOfflineItem(
  cardId: string,
  s: Sentence,
  allSentences: Sentence[],
  index: number,
  cardIdSeed: number,
): FactCheckItem {
  const seed = cardIdSeed + index * 7919;
  const difficultyCycle: FactCheckItem['difficulty'][] = ['easy', 'medium', 'hard'];
  const difficulty = difficultyCycle[index % 3];
  const otherYears = [...new Set(allSentences.map((x) => x.year).filter((y): y is string => Boolean(y) && y !== s.year))];

  let question: string;
  let answer: string;
  let distractors: string[];

  if (s.year && otherYears.length >= 1) {
    question = `In what year ${s.text
      .replace(/\b(1[0-9]{3}|20[0-9]{2})\b/, '')
      .replace(/^[^A-Za-z]*/, '')
      .replace(/^[A-Z]/, (c) => c.toLowerCase())
      .replace(/[.,;]\s*$/, '')}?`;
    question = question
      .replace(/^in what year\s+/, (m) => m)
      .replace(/\s{2,}/g, ' ')
      .trim();
    answer = s.year;
    distractors = shuffle(otherYears, seed).slice(0, 3);
    while (distractors.length < 3) {
      const y = parseInt(s.year, 10) + (distractors.length + 1) * 7;
      distractors.push(String(y));
    }
  } else {
    const keyword = extractSubject(s.text, allSentences.map((x) => x.subject.toLowerCase().split(' ')).flat());
    const kw = keyword || s.subject;
    question = `According to the source, what role does "${kw}" play?`;
    answer = s.text.replace(/[.!?]+$/, '');
    distractors = allSentences
      .filter((x) => x !== s)
      .map((x) => x.text.replace(/[.!?]+$/, ''))
      .slice(0, 3);
    while (distractors.length < 3) distractors.push('Not mentioned in the source text.');
  }

  const options = shuffle([answer, ...distractors.slice(0, 3)], seed + 13);

  return {
    id: `${cardId}-r2-${index + 1}`,
    question: question || `What does the source say about ${s.subject}?`,
    options,
    answer,
    citation: `source paragraph, sentence ${allSentences.indexOf(s) + 1}: "${s.text.slice(0, 80)}${s.text.length > 80 ? '…' : ''}"`,
    difficulty,
  };
}

function generateOffline(sourceText: string, cardId: string, count: number): FactCheckItem[] {
  const sentences = parseSentences(sourceText);
  if (sentences.length === 0) return [];
  const cardIdSeed = [...cardId].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const items: FactCheckItem[] = [];
  for (let i = 0; i < count; i++) {
    const s = sentences[i % sentences.length];
    items.push(buildOfflineItem(cardId, s, sentences, i, cardIdSeed));
  }
  return items;
}

// ---------- Gemini generation (optional) ----------

const GENERATION_PROMPT = `You are a fact-check assistant. Given SOURCE TEXT, generate N multiple-choice quiz items strictly grounded in the text.
Return ONLY a JSON array. Each element: {"question": string, "options": [4 strings], "answer": string (must appear verbatim as a fact in the source), "citation": string (quote the supporting sentence from the source), "difficulty": "easy"|"medium"|"hard"}.`;

async function generateWithGemini(sourceText: string, cardId: string, count: number): Promise<FactCheckItem[] | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${GENERATION_PROMPT}\n\nN=${count}\n\nSOURCE TEXT:\n${sourceText}` }] }],
          generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
        }),
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text) as Array<{
      question?: string;
      options?: string[];
      answer?: string;
      citation?: string;
      difficulty?: string;
    }>;
    if (!Array.isArray(parsed)) return null;
    const difficulties = ['easy', 'medium', 'hard'] as const;
    return parsed
      .filter((p) => p.question && Array.isArray(p.options) && p.options.length >= 2 && p.answer)
      .slice(0, count)
      .map((p, i) => ({
        id: `${cardId}-r2-${i + 1}`,
        question: String(p.question),
        options: p.options!.map(String).slice(0, 4),
        answer: String(p.answer),
        citation: String(p.citation || 'Source text'),
        difficulty: (difficulties.includes(p.difficulty as FactCheckItem['difficulty'])
          ? p.difficulty
          : 'medium') as FactCheckItem['difficulty'],
      }));
  } catch {
    return null;
  }
}

// ---------- Verification ----------

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Token-overlap grounding check: the answer/citation must substantially appear in the source
function groundedScore(claim: string, sourceText: string): number {
  const n = normalize(claim);
  if (!n) return 0;
  const ns = normalize(sourceText);
  const tokens = n.split(' ').filter((t) => t.length > 2);
  if (tokens.length === 0) return n.length > 0 && ns.includes(n) ? 1 : 0;
  let found = 0;
  for (const t of tokens) {
    if (ns.includes(t)) found++;
  }
  return found / tokens.length;
}

export function verifyAgainstSource(item: FactCheckItem, sourceText: string): VerifyResult {
  if (!item.answer || !item.question) {
    return { accepted: false, reason: 'Missing question or answer', score: 0 };
  }
  const answerScore = groundedScore(item.answer, sourceText);
  if (answerScore < 0.8) {
    return { accepted: false, reason: 'Answer not grounded in source text', score: answerScore };
  }
  const citationScore = groundedScore(item.citation, sourceText);
  if (citationScore < 0.8) {
    return { accepted: false, reason: 'Citation not found in source text', score: citationScore };
  }
  if (!item.options.includes(item.answer)) {
    return { accepted: false, reason: 'Answer not present among the options', score: 0.5 };
  }
  if (new Set(item.options).size !== item.options.length) {
    return { accepted: false, reason: 'Duplicate options in item', score: 0.5 };
  }
  return { accepted: true, reason: 'Grounded in source', score: (answerScore + citationScore) / 2 };
}

// ---------- Public API ----------

export async function generateItemsFromSource(
  sourceText: string,
  cardId: string,
  count = 50,
): Promise<FactCheckItem[]> {
  const trimmed = sourceText.trim();
  if (!trimmed) return [];
  if (isGeminiConfigured()) {
    const remote = await generateWithGemini(trimmed, cardId, count);
    if (remote && remote.length > 0) return remote;
  }
  return generateOffline(trimmed, cardId, count);
}

export async function runBatchAudit(sourceText: string, count = 50): Promise<BatchAudit> {
  const items = await generateItemsFromSource(sourceText, 'r2-lab', count);
  const accepted: FactCheckItem[] = [];
  const results: Array<{ item: FactCheckItem; result: VerifyResult }> = [];
  for (const item of items) {
    const result = verifyAgainstSource(item, sourceText);
    results.push({ item, result });
    if (result.accepted) accepted.push(item);
  }
  const total = items.length;
  const rejected = total - accepted.length;
  return {
    total,
    accepted: accepted.length,
    rejected,
    rejectionRate: total === 0 ? 0 : rejected / total,
    items: accepted,
    logCsv: buildLogCsv(results),
  };
}

function buildLogCsv(results: Array<{ item: FactCheckItem; result: VerifyResult }>): string {
  const escape = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [
    ['id', 'question', 'status', 'reason', 'score', 'difficulty', 'answer', 'citation'].join(','),
    ...results.map(({ item, result }) =>
      [
        item.id,
        escape(item.question),
        result.accepted ? 'accepted' : 'rejected',
        escape(result.reason),
        result.score.toFixed(2),
        item.difficulty,
        escape(item.answer),
        escape(item.citation),
      ].join(','),
    ),
  ];
  return rows.join('\n');
}
