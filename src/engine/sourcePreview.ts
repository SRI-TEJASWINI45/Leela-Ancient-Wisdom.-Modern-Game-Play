// "Source to 3 Games" preview: turns pasted source text + facts into a
// one-off content card, checks each fact's citation/grounding, then reuses the
// frozen R1 builders to preview Quiz Race, Match-the-Pairs, and Timeline
// Ordering from that single card. Pure functions, no persistence.

import {
  buildQuiz, buildPairs, buildTimeline,
  type QuizItem, type PairItem, type TimelineItem,
} from '@/engine/cardToGames';
import { normalizeCard, type ContentCard } from '@/engine/contentCards';

export interface SourceFactInput {
  claim: string;
  citation: string;
}

export interface GroundingCheck {
  claim: string;
  citation: string;
  claimGrounded: boolean;
  citationFound: boolean;
  score: number;
}

export interface PreviewResult {
  card: ContentCard;
  checks: GroundingCheck[];
  groundedCount: number;
  quiz: QuizItem[];
  pairs: PairItem[];
  timeline: TimelineItem[];
}

// Same token-overlap heuristic family as the R2 verifier (kept local so the
// frozen r2FactChecker module is not modified or imported into game code).
function overlapScore(claim: string, sourceText: string): number {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const n = norm(claim);
  const ns = norm(sourceText);
  if (!n) return 0;
  const tokens = n.split(' ').filter((t) => t.length > 2);
  if (tokens.length === 0) return ns.includes(n) ? 1 : 0;
  const found = tokens.filter((t) => ns.includes(t)).length;
  return found / tokens.length;
}

const GROUNDING_THRESHOLD = 0.6;

// Parses "claim | citation" lines (citation optional).
export function parseFactsInput(raw: string): SourceFactInput[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [claim, citation] = line.split('|').map((s) => s.trim());
      return { claim: claim || '', citation: citation || '' };
    })
    .filter((f) => f.claim.length > 0)
    .slice(0, 30);
}

// Checks every fact's claim against the source and whether its citation text
// actually appears in the source (exact substring, case-insensitive).
export function checkGrounding(facts: SourceFactInput[], sourceText: string): GroundingCheck[] {
  const lowerSource = sourceText.toLowerCase();
  return facts.map((f) => {
    const score = overlapScore(f.claim, sourceText);
    return {
      claim: f.claim,
      citation: f.citation,
      claimGrounded: score >= GROUNDING_THRESHOLD,
      citationFound: f.citation.length > 0 && lowerSource.includes(f.citation.toLowerCase()),
      score: Math.round(score * 100) / 100,
    };
  });
}

// One card in, all three game previews out.
export function buildPreview(
  sourceText: string,
  title: string,
  topic: string,
  facts: SourceFactInput[],
): PreviewResult {
  const card = normalizeCard({
    id: 'preview-card',
    title: title.trim() || 'Untitled Preview',
    topic: topic.trim() || 'Preview',
    status: 'approved',
    source_text: sourceText.trim() || undefined,
    facts: facts.map((f, i) => ({
      id: `pf${i + 1}`,
      claim: f.claim,
      citation: f.citation || title.trim() || 'Source text',
    })),
  });
  const checks = checkGrounding(facts, sourceText);
  return {
    card,
    checks,
    groundedCount: checks.filter((c) => c.claimGrounded).length,
    quiz: buildQuiz(card),
    pairs: buildPairs(card),
    timeline: buildTimeline(card),
  };
}
