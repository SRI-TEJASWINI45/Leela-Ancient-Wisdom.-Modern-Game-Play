// R3: Learning gain measurement — 10-question pre/post tests per content card,
// per-learner gain computation, demo cohort seeding, and raw-score CSV export.
// Writes through to Supabase when signed in; always mirrors to localStorage.

import { supabase } from '@/lib/supabase';
import type { ContentCard } from '@/engine/contentCards';

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  citation: string;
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

// ---------- Deterministic test generation from a card ----------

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

function extractYearFromClaim(claim: string): number | null {
  const m = claim.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return m ? parseInt(m[0], 10) : null;
}

// Build a deterministic 10-question test. `variant` 0 = pre, 1 = post:
// same underlying facts, different option order/distractor shifts so the post
// test isn't a verbatim repeat.
export function buildAssessment(card: ContentCard, variant: 0 | 1): AssessmentQuestion[] {
  const seed = [...card.id].reduce((acc, c) => acc + c.charCodeAt(0), 0) + variant * 101;
  const facts = card.facts.length > 0 ? card.facts : [];
  const questions: AssessmentQuestion[] = [];

  for (let i = 0; i < 10; i++) {
    const fact = facts[i % Math.max(1, facts.length)];
    if (!fact) break;
    const others = facts.filter((_, j) => j !== i % facts.length);
    const year = extractYearFromClaim(fact.claim);
    const isPre = variant === 0;

    let options: string[];
    let answer: string;
    if (year !== null && others.length > 0) {
      const otherYear = extractYearFromClaim(others[i % others.length].claim);
      const shifted = year + (isPre ? (i % 2 === 0 ? 7 : -11) : (i % 2 === 0 ? -9 : 13));
      answer = fact.claim;
      options = seededShuffle([
        fact.claim,
        fact.claim.replace(String(year), String(shifted)),
        otherYear !== null && otherYear !== year
          ? others[i % others.length].claim
          : fact.claim.replace(String(year), String(year + 21)),
        `Not this one: ${others[0]?.claim || 'None of the above'}`,
      ], seed + i);
    } else {
      answer = fact.claim;
      options = seededShuffle([
        fact.claim,
        `Not this one: ${others[i % Math.max(1, others.length)]?.claim || 'None of the above'}`,
        `Unrelated to the source: ${fact.citation}`,
        'None of the above',
      ], seed + i);
    }

    questions.push({
      id: `${card.id}-${variant === 0 ? 'pre' : 'post'}-q${i + 1}`,
      question: `Which statement is correct for "${card.title}"?`,
      options,
      answerIndex: options.indexOf(answer),
      citation: fact.citation,
    });
  }
  return questions;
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
  'Demo Learner 01', 'Demo Learner 02', 'Demo Learner 03', 'Demo Learner 04',
  'Demo Learner 05', 'Demo Learner 06', 'Demo Learner 07', 'Demo Learner 08',
  'Demo Learner 09', 'Demo Learner 10', 'Demo Learner 11', 'Demo Learner 12',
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

// ---------- Weak topics (sorted lowest avg first) ----------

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
