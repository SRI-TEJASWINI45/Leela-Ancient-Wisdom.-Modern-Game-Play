import type { ContentCard, ContentCardFact } from './contentCards';

export interface QuizItem {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  citation: string;
}

export interface PairItem {
  id: string;
  left: string;
  right: string;
  pairKey: string;
}

export interface TimelineItem {
  id: string;
  claim: string;
  year: number;
  citation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function extractYear(fact: ContentCardFact): number | null {
  if (typeof fact.year === 'number') return fact.year;
  if (typeof fact.order === 'number') return fact.order;
  const match = fact.claim.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return match ? parseInt(match[1], 10) : null;
}

// GAME 1: Quiz Race — one question per fact, 3 distractors from sibling facts
export function buildQuiz(card: ContentCard): QuizItem[] {
  return card.facts.map((fact, i) => {
    const others = card.facts.filter((_, j) => j !== i);
    const distractors = shuffle(others)
      .slice(0, 3)
      .map((o) => {
        // Distort the claim so it is clearly wrong but plausible
        const year = extractYear(o);
        if (year !== null) {
          const shifted = year + (i % 2 === 0 ? 7 : -11);
          return o.claim.replace(String(year), String(shifted));
        }
        return `Not this one: ${o.claim}`;
      });
    const options = shuffle([fact.claim, ...distractors]);
    return {
      id: `quiz-${fact.id}`,
      question: `Which statement is correct for "${card.title}"?`,
      options,
      answerIndex: options.indexOf(fact.claim),
      citation: fact.citation,
    };
  });
}

// GAME 2: Match the Pairs — entity <-> fact, keyed by pairKey
export function buildPairs(card: ContentCard): PairItem[] {
  return card.facts.map((fact) => ({
    id: `pair-${fact.id}`,
    left: fact.pairKey ?? fact.claim,
    right: fact.claim,
    pairKey: fact.pairKey ?? fact.id,
  }));
}

// GAME 3: Timeline Ordering — facts with years, in shuffled order.
// Cards whose facts carry no year/order (e.g. some teacher uploads) fall back
// to their listed order as pseudo-years so the mode stays playable.
export function buildTimeline(card: ContentCard): TimelineItem[] {
  const dated = card.facts
    .map((f) => ({ fact: f, year: extractYear(f) }))
    .filter((x): x is { fact: ContentCardFact; year: number } => x.year !== null);
  const source = dated.length > 0
    ? dated
    : card.facts.map((fact, i) => ({ fact, year: i + 1 }));
  return shuffle(
    source.map(({ fact, year }) => ({
      id: `tl-${fact.id}`,
      claim: fact.claim,
      year,
      citation: fact.citation,
    }))
  );
}

export function checkTimelineOrder(items: TimelineItem[], submittedIds: string[]): boolean {
  const byId = new Map(items.map((it) => [it.id, it]));
  const orderedYears = submittedIds
    .map((id) => byId.get(id))
    .filter((it): it is TimelineItem => it !== undefined)
    .map((it) => it.year);
  for (let i = 1; i < orderedYears.length; i++) {
    if (orderedYears[i] < orderedYears[i - 1]) return false;
  }
  return orderedYears.length === items.length;
}
