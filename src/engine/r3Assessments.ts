// R3: Learning gain measurement — rich 10-question pre/post tests per content
// card AND from arbitrary custom text (Gemini when configured, smart sentence
// extractor offline), per-learner gain computation, demo cohort, CSV export.
// Writes through to Supabase when signed in; always mirrors to localStorage.

import { supabase } from '@/lib/supabase';
import type { ContentCard } from '@/engine/contentCards';

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  citation: string;
  explanation: string;
  topic: string;
  source: string;
}

export interface AssessmentAttempt {
  id: string;
  learnerName: string;
  cardId: string;
  kind: 'pre' | 'post';
  score: number;
  isDemo: boolean;
  at: string;
}

export interface LearningGain {
  learnerName: string;
  cardId: string;
  preScore: number | null;
  postScore: number | null;
  gain: number;
  gainPercent: number;
}

export interface CohortStats {
  count: number;
  avgPre: number;
  avgPost: number;
  avgGain: number;
  avgGainPercent: number;
}

const LS_KEY = 'leela-r3-attempts';

const MODEL = import.meta.env.VITE_MITRA_AI_MODEL as string | undefined;
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

export function isGeminiConfigured(): boolean {
  return Boolean(MODEL && API_KEY);
}

// ---------- Seed extraction ----------

interface Seed {
  claim: string;
  citation: string;
  year: number | null;
}

function extractYearFromClaim(claim: string): number | null {
  const m = claim.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return m ? parseInt(m[0], 10) : null;
}

function seedsFromCard(card: ContentCard): Seed[] {
  return card.facts.map((f) => ({
    claim: f.claim,
    citation: f.citation,
    year: extractYearFromClaim(f.claim),
  }));
}

function seedsFromText(text: string, citation: string): Seed[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20)
    .slice(0, 12)
    .map((s) => ({ claim: s, citation, year: extractYearFromClaim(s) }));
}

// ---------- Deterministic question builder (offline) ----------

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hashText(text: string): number {
  return [...text].reduce((acc, c) => acc + c.charCodeAt(0), 0);
}

const CLAIM_STEMS: Array<(title: string) => string> = [
  (title) => `Which statement is correct for "${title}"?`,
  () => 'According to the source, which of the following is true?',
  () => 'Which detail does the source confirm?',
  () => 'Pick the fact the source actually supports.',
];

// Post-test uses a different stem cycle + different distractor shifts so it is
// not a verbatim repeat of the pre-test.
const CLAIM_STEMS_POST: Array<(title: string) => string> = [
  (title) => `Having studied "${title}", which statement is accurate?`,
  () => 'Which claim is backed by the source material?',
  () => 'Which of these matches what the source records?',
  () => 'Choose the statement the source verifies.',
];

function shortClause(claim: string, year: number | null): string {
  if (year !== null) {
    const upTo = claim.indexOf(String(year));
    const head = upTo > 0 ? claim.slice(0, upTo) : claim;
    return head.trim().replace(/[,;:]$/, '').slice(0, 70);
  }
  return claim.slice(0, 60);
}

function buildQuestionsFromSeeds(
  seeds: Seed[],
  opts: { idPrefix: string; title: string; topic: string; variant: 0 | 1; seedBase: number; count?: number },
): AssessmentQuestion[] {
  const count = opts.count ?? 10;
  if (seeds.length === 0) return [];
  const isPre = opts.variant === 0;
  const stems = isPre ? CLAIM_STEMS : CLAIM_STEMS_POST;
  const yearShift = isPre ? 7 : -9;
  const questions: AssessmentQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const seed = seeds[i % seeds.length];
    const others = seeds.filter((s) => s !== seed);
    const seedRand = opts.seedBase + i * 17 + opts.variant * 101;
    const slot = i % 4;

    let question: string;
    let answer: string;
    let options: string[];

    if (seed.year !== null && slot === 3 && others.length > 0) {
      // Year-options variant: numeric distractors
      const yearPool = [
        seed.year,
        ...others.map((o) => (o.year !== null ? o.year : (seed.year as number) + yearShift)),
        (seed.year as number) + yearShift + 4,
        (seed.year as number) - yearShift - 3,
      ];
      const uniqueYears = [...new Set(yearPool)].slice(0, 4);
      while (uniqueYears.length < 4) uniqueYears.push((uniqueYears[0] as number) + uniqueYears.length * 6);
      answer = String(seed.year);
      options = seededShuffle(uniqueYears.map(String), seedRand);
      question = `Which year does the source record for: "${shortClause(seed.claim, seed.year)}"?`;
    } else {
      // Claim-options variant with mutated distractor
      answer = seed.claim;
      const pool: string[] = [];
      if (seed.year !== null) {
        pool.push(seed.claim.replace(String(seed.year), String(seed.year + yearShift)));
      }
      for (const o of others.slice(0, 2)) pool.push(o.claim);
      pool.push('None of the above');
      let distractors = [...new Set(pool)].filter((p) => p !== answer).slice(0, 3);
      let pad = 1;
      while (distractors.length < 3 && others.length > 0) {
        distractors.push(`Not this one: ${others[(i + pad) % others.length].claim}`);
        pad++;
      }
      options = seededShuffle([answer, ...distractors], seedRand + 13);
      question = stems[i % stems.length](opts.title);
      if (seed.year !== null && slot === 2) {
        question = `What does the source say happened in ${seed.year}?`;
      }
    }

    questions.push({
      id: `${opts.idPrefix}-q${i + 1}`,
      question,
      options,
      answerIndex: options.indexOf(answer),
      citation: seed.citation,
      explanation: `Correct: "${seed.claim}" — recorded in the source (${seed.citation}).`,
      topic: opts.topic,
      source: seed.claim,
    });
  }
  return questions;
}

// Rich deterministic pre/post pair for a content card
export function buildAssessment(card: ContentCard, variant: 0 | 1): AssessmentQuestion[] {
  return buildQuestionsFromSeeds(seedsFromCard(card), {
    idPrefix: `${card.id}-${variant === 0 ? 'pre' : 'post'}`,
    title: card.title,
    topic: card.topic,
    variant,
    seedBase: hashText(card.id),
  });
}

// ---------- Gemini generation for custom content ----------

const CUSTOM_PROMPT = `You are an assessment writer. Given SOURCE TEXT, write 20 multiple-choice questions: the first 10 are a PRE-TEST (baseline check) and the last 10 are a POST-TEST on the same material with different stems and option order.
Return ONLY a JSON array of 20 items: {"question": string, "options": [4 strings], "answer": string (must be supported by the source), "explanation": string (why the answer is correct), "source": string (the supporting sentence from the source text)}.`;

async function generateGeminiPair(
  text: string,
  topic: string,
): Promise<{ pre: AssessmentQuestion[]; post: AssessmentQuestion[] } | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${CUSTOM_PROMPT}\n\nSOURCE TEXT:\n${text}` }] }],
          generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
        }),
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const raw: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Array<{
      question?: string;
      options?: string[];
      answer?: string;
      explanation?: string;
      source?: string;
    }>;
    if (!Array.isArray(parsed)) return null;
    const valid = parsed
      .filter((p) => p.question && Array.isArray(p.options) && p.options.length >= 2 && p.answer && p.explanation)
      .slice(0, 20);
    if (valid.length < 20) return null;
    const toQuestion = (p: (typeof valid)[number], i: number, prefix: string): AssessmentQuestion => ({
      id: `custom-${prefix}-q${i + 1}`,
      question: String(p.question),
      options: p.options!.map(String).slice(0, 4),
      answerIndex: p.options!.map(String).indexOf(String(p.answer)),
      citation: String(p.source || 'Source text'),
      explanation: String(p.explanation),
      topic: topic || 'Custom',
      source: String(p.source || text.slice(0, 120)),
    });
    const fixIndex = (q: AssessmentQuestion): AssessmentQuestion =>
      q.answerIndex < 0 ? { ...q, answerIndex: 0 } : q;
    return {
      pre: valid.slice(0, 10).map((p, i) => fixIndex(toQuestion(p, i, 'pre'))),
      post: valid.slice(10, 20).map((p, i) => fixIndex(toQuestion(p, i, 'post'))),
    };
  } catch {
    return null;
  }
}

// ---------- Public: custom content pre/post generation ----------

export async function buildAssessmentPair(
  text: string,
  topic: string,
): Promise<{ pre: AssessmentQuestion[]; post: AssessmentQuestion[] }> {
  const trimmed = text.trim();
  if (!trimmed) return { pre: [], post: [] };
  if (isGeminiConfigured()) {
    const gemini = await generateGeminiPair(trimmed, topic);
    if (gemini) return gemini;
  }
  const seeds = seedsFromText(trimmed, 'Source passage');
  if (seeds.length === 0) return { pre: [], post: [] };
  const title = topic.trim() || 'Custom Content';
  const cleanTopic = topic.trim() || 'Custom';
  const seedBase = hashText(trimmed.slice(0, 64));
  return {
    pre: buildQuestionsFromSeeds(seeds, {
      idPrefix: 'custom-pre', title, topic: cleanTopic, variant: 0, seedBase,
    }),
    post: buildQuestionsFromSeeds(seeds, {
      idPrefix: 'custom-post', title, topic: cleanTopic, variant: 1, seedBase,
    }),
  };
}

// ---------- Persistence ----------

function readLocal(): AssessmentAttempt[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as AssessmentAttempt[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(attempts: AssessmentAttempt[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(attempts.slice(-500)));
  } catch {
    // storage full or blocked — ignore
  }
}

async function fetchRemoteAttempts(): Promise<AssessmentAttempt[] | null> {
  try {
    const { data, error } = await supabase
      .from('r3_assessment_attempts')
      .select('id, learner_name, card_id, kind, score, is_demo, created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error || !data) return null;
    return data.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      learnerName: String(r.learner_name),
      cardId: String(r.card_id),
      kind: r.kind as 'pre' | 'post',
      score: Number(r.score),
      isDemo: Boolean(r.is_demo),
      at: String(r.created_at),
    }));
  } catch {
    return null;
  }
}

async function insertRemoteAttempts(attempts: Omit<AssessmentAttempt, 'id' | 'at'>[]): Promise<string[] | null> {
  try {
    const { data, error } = await supabase
      .from('r3_assessment_attempts')
      .insert(
        attempts.map((a) => ({
          learner_name: a.learnerName,
          card_id: a.cardId,
          kind: a.kind,
          score: a.score,
          is_demo: a.isDemo,
        })),
      )
      .select('id, created_at');
    if (error || !data) return null;
    return data.map((r: Record<string, unknown>) => String(r.id));
  } catch {
    return null;
  }
}

export async function loadAttempts(): Promise<AssessmentAttempt[]> {
  const local = readLocal();
  const remote = await fetchRemoteAttempts();
  if (!remote) return local;
  // Merge, dedupe by (learner, card, kind, score, demo) to survive double inserts
  const seen = new Set<string>();
  const merged = [...remote, ...local].filter((a) => {
    const k = `${a.learnerName}|${a.cardId}|${a.kind}|${a.score}|${a.isDemo}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return merged;
}

export async function saveAttempt(
  attempt: Omit<AssessmentAttempt, 'id' | 'at'>,
): Promise<void> {
  const local = readLocal();
  const localEntry: AssessmentAttempt = {
    ...attempt,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
  };
  writeLocal([...local, localEntry]);
  const ids = await insertRemoteAttempts([attempt]);
  if (ids && ids.length > 0) {
    // Backfill the remote id/at onto the local mirror copy
    const all = readLocal();
    const idx = all.findIndex((a) => a.id === localEntry.id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], id: ids[0] };
      writeLocal(all);
    }
  }
}

// ---------- Demo cohort (synthetic, no PII) ----------

export const DEMO_LEARNERS = [
  'Ananya Rao', 'Rohan Verma', 'Meera Nair', 'Karthik Reddy',
  'Divya Sharma', 'Aarav Kulkarni', 'Sneha Iyer', 'Vikram Das',
  'Pooja Menon', 'Siddharth Joshi', 'Neha Gupta', 'Harsha Vardhan',
] as const;

export function isDemoCohortSeeded(attempts: AssessmentAttempt[]): boolean {
  return attempts.some((a) => a.isDemo);
}

// Seeds 12 synthetic learners with realistic pre/post pairs across the first
// two cards. Deterministic — the same demo data every time.
export async function seedDemoCohort(cards: ContentCard[]): Promise<void> {
  const cardIds = cards.slice(0, 2).map((c) => c.id);
  if (cardIds.length === 0) return;
  const pattern = [
    [3, 8], [5, 9], [4, 6], [6, 10], [2, 7], [5, 8],
    [7, 9], [3, 5], [4, 9], [6, 8], [5, 10], [2, 6],
  ];
  const attempts: Omit<AssessmentAttempt, 'id' | 'at'>[] = [];
  DEMO_LEARNERS.forEach((name, i) => {
    const [pre, post] = pattern[i % pattern.length];
    const cardId = cardIds[i % cardIds.length];
    attempts.push({ learnerName: name, cardId, kind: 'pre', score: pre, isDemo: true });
    attempts.push({ learnerName: name, cardId, kind: 'post', score: post, isDemo: true });
  });
  writeLocal([...readLocal(), ...attempts.map((a, i) => ({
    ...a,
    id: `demo-${i}`,
    at: new Date(Date.UTC(2026, 0, 10 + Math.floor(i / 2), 9, 0, 0)).toISOString(),
  }))]);
  await insertRemoteAttempts(attempts);
}

// ---------- Gain computation ----------

export function computeGains(attempts: AssessmentAttempt[]): LearningGain[] {
  const byKey = new Map<string, { pre: number | null; post: number | null; name: string; cardId: string }>();
  for (const a of attempts) {
    const key = `${a.learnerName}|${a.cardId}`;
    if (!byKey.has(key)) byKey.set(key, { pre: null, post: null, name: a.learnerName, cardId: a.cardId });
    const e = byKey.get(key)!;
    if (a.kind === 'pre') e.pre = Math.max(e.pre ?? 0, a.score);
    else e.post = Math.max(e.post ?? 0, a.score);
  }
  return [...byKey.values()]
    .filter((e) => e.pre !== null || e.post !== null)
    .map((e) => {
      const pre = e.pre ?? 0;
      const post = e.post ?? 0;
      const gain = e.pre !== null && e.post !== null ? post - pre : 0;
      return {
        learnerName: e.name,
        cardId: e.cardId,
        preScore: e.pre,
        postScore: e.post,
        gain,
        gainPercent: pre > 0 ? Math.round((gain / pre) * 100) : post > 0 ? 100 : 0,
      };
    })
    .sort((a, b) => b.gain - a.gain);
}

export function computeCohortStats(gains: LearningGain[]): CohortStats {
  if (gains.length === 0) return { count: 0, avgPre: 0, avgPost: 0, avgGain: 0, avgGainPercent: 0 };
  const complete = gains.filter((g) => g.preScore !== null && g.postScore !== null);
  const n = complete.length || gains.length;
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const avgPre = sum(complete.map((g) => g.preScore ?? 0)) / (complete.length || 1);
  const avgPost = sum(complete.map((g) => g.postScore ?? 0)) / (complete.length || 1);
  const avgGain = sum(complete.map((g) => g.gain)) / (complete.length || 1);
  return {
    count: gains.length,
    avgPre: Math.round(avgPre * 10) / 10,
    avgPost: Math.round(avgPost * 10) / 10,
    avgGain: Math.round(avgGain * 10) / 10,
    avgGainPercent: n > 0 ? Math.round((avgGain / Math.max(avgPre, 1)) * 100) : 0,
  };
}

// ---------- Exports ----------

export function buildScoresCsv(gains: LearningGain[]): string {
  const escape = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [
    ['learner_name', 'card_id', 'pre_score', 'post_score', 'gain', 'gain_percent'].join(','),
    ...gains.map((g) =>
      [escape(g.learnerName), escape(g.cardId), g.preScore ?? '', g.postScore ?? '', g.gain, g.gainPercent].join(','),
    ),
  ];
  return rows.join('\n');
}

export function buildScoresJson(gains: LearningGain[]): string {
  return JSON.stringify(
    {
      note: 'Demo/Synthetic data — no PII',
      cohort: computeCohortStats(gains),
      learners: gains,
    },
    null,
    2,
  );
}

// ---------- Per-learner breakdown (strengths / missed / next step) ----------

export interface LearnerBreakdown {
  strengths: string[];
  missed: string[];
  nextStep: string;
}

// Derive a clean per-learner story from their attempts: which topics they
// mastered (post >= 8 or strong gain), which they missed (post < 6), and a
// one-line next step. Deterministic, no extra data needed.
export function computeLearnerBreakdown(
  attempts: AssessmentAttempt[],
  learnerName: string,
  cardTitles: Map<string, string>,
): LearnerBreakdown {
  const mine = attempts.filter((a) => a.learnerName === learnerName);
  const strengths: string[] = [];
  const missed: string[] = [];

  const byCard = new Map<string, { pre: number | null; post: number | null }>();
  for (const a of mine) {
    if (!byCard.has(a.cardId)) byCard.set(a.cardId, { pre: null, post: null });
    const e = byCard.get(a.cardId)!;
    if (a.kind === 'pre') e.pre = Math.max(e.pre ?? 0, a.score);
    else e.post = Math.max(e.post ?? 0, a.score);
  }

  for (const [cardId, scores] of byCard) {
    const title = cardTitles.get(cardId) || cardId;
    if (scores.post !== null && scores.post >= 8) {
      strengths.push(title);
    } else if (scores.post !== null && scores.post < 6) {
      missed.push(title);
    }
  }

  let nextStep: string;
  if (missed.length > 0) {
    nextStep = `Revisit "${missed[0]}" and re-take the post-test to close the gap.`;
  } else if (strengths.length > 0 && byCard.size === strengths.length) {
    nextStep = 'All topics mastered so far — move on to the next content card.';
  } else if (strengths.length > 0) {
    nextStep = `Solid on "${strengths[0]}" — polish the remaining topics before the next post-test.`;
  } else {
    nextStep = 'Take both pre and post tests on a card to unlock a personalised insight.';
  }
  return { strengths, missed, nextStep };
}

export interface TopicScore {
  cardId: string;
  cardTitle: string;
  avgScore: number;
  attempts: number;
}

export function computeWeakTopics(attempts: AssessmentAttempt[], cards: ContentCard[]): TopicScore[] {
  const titles = new Map(cards.map((c) => [c.id, c.title] as const));
  const byCard = new Map<string, number[]>();
  for (const a of attempts) {
    if (!byCard.has(a.cardId)) byCard.set(a.cardId, []);
    byCard.get(a.cardId)!.push(a.score);
  }
  return [...byCard.entries()]
    .map(([cardId, scores]) => ({
      cardId,
      cardTitle: titles.get(cardId) || cardId,
      avgScore: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10,
      attempts: scores.length,
    }))
    .sort((a, b) => a.avgScore - b.avgScore);
}
