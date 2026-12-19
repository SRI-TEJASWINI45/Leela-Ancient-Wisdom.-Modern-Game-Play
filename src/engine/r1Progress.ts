import { supabase } from '@/lib/supabase';

// R1 persistence: points, streak, bestStreak, level, completed rounds per user.
// Writes through to Supabase when signed in; always mirrors to localStorage
// so demos persist even if the network fails.

export interface R1GameState {
  points: number;
  streak: number;
  bestStreak: number;
  level: number;
  rounds: R1RoundRecord[];
}

export interface R1RoundRecord {
  gameId: 'quiz-race' | 'match-pairs' | 'timeline-order';
  cardId: string;
  score: number;
  correct: number;
  total: number;
  at: string;
}

const LS_KEY = 'leela-r1-progress';

interface StoredR1 {
  points: number;
  streak: number;
  bestStreak: number;
  level: number;
  rounds: R1RoundRecord[];
  userId: string | null;
}

function readLocal(userId: string | null): StoredR1 {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredR1;
      if (!userId || parsed.userId === userId) return parsed;
    }
  } catch {
    // corrupted storage — start fresh
  }
  return { points: 0, streak: 0, bestStreak: 0, level: 1, rounds: [], userId };
}

function writeLocal(state: StoredR1): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked — ignore
  }
}

export function getLocalProgress(userId: string | null): R1GameState {
  const s = readLocal(userId);
  return { points: s.points, streak: s.streak, bestStreak: s.bestStreak, level: s.level, rounds: s.rounds };
}

// Level curve: every 500 points = +1 level
export function levelForPoints(points: number): number {
  return Math.max(1, Math.floor(points / 500) + 1);
}

async function fetchRemote(userId: string): Promise<R1GameState | null> {
  try {
    const { data, error } = await supabase
      .from('r1_progress')
      .select('points, streak, best_streak, level')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return null;
    const { data: roundsData } = await supabase
      .from('r1_rounds')
      .select('game_id, card_id, score, correct, total, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    return {
      points: data.points || 0,
      streak: data.streak || 0,
      bestStreak: data.best_streak || 0,
      level: data.level || 1,
      rounds: (roundsData || []).map((r: Record<string, unknown>) => ({
        gameId: r.game_id as R1RoundRecord['gameId'],
        cardId: r.card_id as string,
        score: r.score as number,
        correct: r.correct as number,
        total: r.total as number,
        at: r.created_at as string,
      })),
    };
  } catch {
    return null;
  }
}

async function upsertRemote(userId: string, state: R1GameState): Promise<void> {
  try {
    await supabase.from('r1_progress').upsert({
      user_id: userId,
      points: state.points,
      streak: state.streak,
      best_streak: state.bestStreak,
      level: state.level,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

async function insertRoundRemote(userId: string, round: R1RoundRecord): Promise<void> {
  try {
    await supabase.from('r1_rounds').insert({
      user_id: userId,
      game_id: round.gameId,
      card_id: round.cardId,
      score: round.score,
      correct: round.correct,
      total: round.total,
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

// Load merged progress: prefer remote when signed in, fall back to local.
export async function loadR1Progress(userId: string | null): Promise<R1GameState> {
  const local = getLocalProgress(userId);
  if (!userId) return local;
  const remote = await fetchRemote(userId);
  if (!remote) return local;
  // Merge: take max of each metric, remote rounds win
  return {
    points: Math.max(local.points, remote.points),
    streak: Math.max(local.streak, remote.streak),
    bestStreak: Math.max(local.bestStreak, remote.bestStreak),
    level: Math.max(local.level, remote.level),
    rounds: remote.rounds.length > 0 ? remote.rounds : local.rounds,
  };
}

// Record a completed round. Returns updated state.
export async function recordR1Round(
  userId: string | null,
  gameId: R1RoundRecord['gameId'],
  cardId: string,
  score: number,
  correct: number,
  total: number,
): Promise<R1GameState> {
  const current = getLocalProgress(userId);
  const round: R1RoundRecord = { gameId, cardId, score, correct, total, at: new Date().toISOString() };
  const updated: R1GameState = {
    points: current.points + score,
    streak: current.streak + 1,
    bestStreak: Math.max(current.bestStreak, current.streak + 1),
    level: levelForPoints(current.points + score),
    rounds: [round, ...current.rounds].slice(0, 30),
  };
  writeLocal({ ...updated, userId });
  if (userId) {
    await insertRoundRemote(userId, round);
    await upsertRemote(userId, updated);
  }
  return updated;
}

export function resetR1Progress(userId: string | null): void {
  writeLocal({ points: 0, streak: 0, bestStreak: 0, level: 1, rounds: [], userId });
}
