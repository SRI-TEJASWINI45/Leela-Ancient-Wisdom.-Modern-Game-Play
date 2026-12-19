import { describe, it, expect } from 'vitest';
import { buildQuiz, buildPairs, buildTimeline, checkTimelineOrder } from '@/engine/cardToGames';
import { normalizeCard, fallbackCards } from '@/engine/contentCards';

const sample = normalizeCard({
  id: 'card-001',
  title: 'The River Valley Observatories of Kalinga',
  topic: 'Ancient Science',
  facts: [
    { id: 'f1', claim: 'Brass meridian dial established in 1740', year: 1740, citation: 'Kalinga coastal records' },
    { id: 'f2', claim: 'Shadow tables used for coastal voyages by 1785', year: 1785, citation: 'Mariner shadow tables' },
    { id: 'f3', claim: 'Restored by local artisans in 1820', year: 1820, citation: 'Restoration guild ledger' },
  ],
});

describe('cardToGames engine', () => {
  it('builds a valid quiz from one card', () => {
    const quiz = buildQuiz(sample);
    expect(quiz).toHaveLength(sample.facts.length);
    for (const q of quiz) {
      expect(q.options).toContain(q.options[q.answerIndex]);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.citation).toBeTruthy();
    }
  });

  it('builds pair items keyed by pairKey', () => {
    const pairs = buildPairs(sample);
    expect(pairs).toHaveLength(sample.facts.length);
    for (const p of pairs) {
      expect(p.left).toBeTruthy();
      expect(p.right).toBe(sample.facts.find((f) => f.pairKey === p.pairKey)?.claim);
    }
  });

  it('builds a shuffled timeline with years', () => {
    const timeline = buildTimeline(sample);
    expect(timeline).toHaveLength(3);
    for (const t of timeline) {
      expect(typeof t.year).toBe('number');
      expect(t.claim).toBeTruthy();
    }
  });

  it('validates correct and incorrect timeline orderings', () => {
    const timeline = buildTimeline(sample);
    const sorted = [...timeline].sort((a, b) => a.year - b.year).map((t) => t.id);
    const reversed = [...sorted].reverse();
    expect(checkTimelineOrder(timeline, sorted)).toBe(true);
    expect(checkTimelineOrder(timeline, reversed)).toBe(false);
  });

  it('fallback cards always produce playable games', () => {
    for (const card of fallbackCards) {
      expect(card.facts.length).toBeGreaterThanOrEqual(3);
      expect(buildQuiz(card).length).toBeGreaterThan(0);
      expect(buildPairs(card).length).toBeGreaterThan(0);
      expect(buildTimeline(card).length).toBeGreaterThan(0);
    }
  });
});
