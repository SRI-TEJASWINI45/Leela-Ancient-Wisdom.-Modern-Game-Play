// Custom card builder: takes title, source text, optional "claim | citation"
// facts (or plain sentences), and a language tag; returns a grounding report
// plus ready-to-play previews for all three R1 games and a 10-question pre/post
// test pair. Fully offline — reuses the existing frozen builders
// (cardToGames, r3Assessments, r2FactChecker) without modifying them.

import {
  buildQuiz, buildPairs, buildTimeline,
  type QuizItem, type PairItem, type TimelineItem,
} from '@/engine/cardToGames';
import { buildAssessment, type AssessmentQuestion } from '@/engine/r3Assessments';
import { verifyAgainstSource } from '@/engine/r2FactChecker';
import { normalizeCard, type ContentCard } from '@/engine/contentCards';

export type BuilderLanguage = 'en' | 'te' | 'hi';

export interface CustomCardInput {
  title: string;
  sourceText: string;
  facts?: string; // lines of "claim | citation" or plain sentences
  language?: BuilderLanguage;
}

export interface FactCheckStatus {
  claim: string;
  citation: string;
  accepted: boolean;
  reason: string;
  score: number;
  citationFoundInSource: boolean;
}

export interface GroundingSummary {
  totalFacts: number;
  acceptedFacts: number;
  rejectedFacts: number;
  citationsFound: number;
  groundingRate: number; // accepted / total, 0–1
}

export interface CustomQuizItem extends QuizItem {
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface CustomCardResult {
  card: ContentCard;
  language: BuilderLanguage;
  factChecks: FactCheckStatus[];
  grounding: GroundingSummary;
  quizRace: CustomQuizItem[];
  matchPairs: PairItem[];
  timelineItems: TimelineItem[]; // year-sorted; fact-order fallback already applied by the builder
  preTest: AssessmentQuestion[]; // 10 questions
  postTest: AssessmentQuestion[]; // 10 different/re-ordered questions
}

const DIFFICULTY_CYCLE: CustomQuizItem['difficulty'][] = ['easy', 'medium', 'hard'];

// ---------- Fact parsing (offline) ----------

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
}

// Accepts "claim | citation" lines; a line without "|" is a plain claim whose
// citation defaults to the card title. Empty facts input falls back to the
// sentences of the source text so a bare paste still produces a playable card.
export function parseFacts(input: CustomCardInput): Array<{ claim: string; citation: string }> {
  const title = input.title.trim() || 'Source text';
  const raw = (input.facts ?? '').trim();
  let parsed: Array<{ claim: string; citation: string }>;
  if (raw.length > 0) {
    parsed = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [claim, citation] = line.split('|').map((s) => s.trim());
        return { claim: claim || '', citation: citation || title };
      })
      .filter((f) => f.claim.length > 0);
  } else {
    parsed = splitSentences(input.sourceText).map((claim) => ({ claim, citation: title }));
  }
  return parsed.slice(0, 30);
}

// ---------- Grounding check ----------

export function checkFactGrounding(
  facts: Array<{ claim: string; citation: string }>,
  sourceText: string,
  title: string,
): FactCheckStatus[] {
  return facts.map((f, i) => {
    // Reuse the frozen R2 verifier: pseudo-item whose answer is the claim and
    // whose only option is that answer, so the grounding rules apply unchanged.
    const result = verifyAgainstSource(
      {
        id: `cc-fact-${i + 1}`,
        question: 'Grounding check',
        options: [f.claim],
        answer: f.claim,
        citation: f.citation,
        difficulty: 'medium',
      },
      sourceText,
    );
    const lowerSource = sourceText.toLowerCase();
    return {
      claim: f.claim,
      citation: f.citation,
      accepted: result.accepted,
      reason: result.reason,
      score: result.score,
      citationFoundInSource: lowerSource.includes(f.citation.toLowerCase()),
    };
  }).map((c) => ({ ...c, claim: c.claim, citation: c.citation || title }));
}

function summarize(checks: FactCheckStatus[]): GroundingSummary {
  const acceptedFacts = checks.filter((c) => c.accepted).length;
  return {
    totalFacts: checks.length,
    acceptedFacts,
    rejectedFacts: checks.length - acceptedFacts,
    citationsFound: checks.filter((c) => c.citationFoundInSource).length,
    groundingRate: checks.length === 0 ? 0 : Math.round((acceptedFacts / checks.length) * 100) / 100,
  };
}

// ---------- Public: one input, everything out ----------

export function buildCustomCard(input: CustomCardInput): CustomCardResult | null {
  const sourceText = input.sourceText.trim();
  if (!sourceText) return null;

  const title = input.title.trim() || 'Untitled Card';
  const topic = title;
  const language: BuilderLanguage = input.language ?? 'en';
  const facts = parseFacts({ ...input, title, sourceText });
  if (facts.length === 0) return null;

  const factChecks = checkFactGrounding(facts, sourceText, title);
  const grounding = summarize(factChecks);

  // Playable card carries every parsed fact; the grounding report tells the
  // caller which ones were rejected — building is never blocked offline.
  const card = normalizeCard({
    id: 'custom-card',
    title,
    topic,
    status: 'approved',
    source_text: sourceText,
    facts: facts.map((f, i) => ({
      id: `cf${i + 1}`,
      claim: f.claim,
      citation: f.citation || title,
    })),
  });

  const quizRace: CustomQuizItem[] = buildQuiz(card).map((q, i) => ({
    ...q,
    difficulty: DIFFICULTY_CYCLE[i % 3],
  }));

  return {
    card,
    language,
    factChecks,
    grounding,
    quizRace, // 20s-timer-ready: items carry citation + difficulty
    matchPairs: buildPairs(card),
    timelineItems: [...buildTimeline(card)].sort((a, b) => a.year - b.year),
    preTest: buildAssessment(card, 0), // 10 questions, baseline variant
    postTest: buildAssessment(card, 1), // 10 different/re-ordered questions
  };
}
