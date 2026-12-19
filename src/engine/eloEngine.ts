// R2 adaptive difficulty: per-user Elo + right/wrong streaks.
// Writes through to Supabase when signed in; always mirrors to localStorage
// so demos persist even if the network fails (same pattern as r1Progress).

import { supabase } from '@/lib/supabase';

export interface EloState {
  eloRating: number;
  rightStreak: number;
  wrongStreak: number;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface EloStep extends EloState {
  stepped: 'up' | 'down' | null;
}

const LS_KEY = 'leela-r1-elo';
export const DEFAULT_ELO = 1200;
const K_FACTOR = 32;
const STREAK_THRESHOLD = 3;
const MIN_ELO = 400;
const MAX_ELO = 2000;

export const difficultyForElo = (elo: number): Difficulty =>
  elo < 1050 ? 'easy' : elo >= 1350 ? 'hard' : 'medium';

function readLocal(userId: string | null): EloState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EloState & { userId: string | null };
      if (!userId || parsed.userId === userId) {
        return { eloRating: parsed.eloRating, rightStreak: parsed.rightStreak, wrongStreak: parsed.wrongStreak };
      }
    }
  } catch {
    // corrupted storage — start fresh
  }
  return { eloRating: DEFAULT_ELO, rightStreak: 0, wrongStreak: 0 };
}

function writeLocal(userId: string | null, state: EloState): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...state, userId }));
  } catch {
    // storage full or blocked — ignore
  }
}

export function getLocalElo(userId: string | null): EloState {
  return readLocal(userId);
}

async function fetchRemote(userId: string): Promise<EloState | null> {
  try {
    const { data, error } = await supabase
      .from('r1_elo')
      .select('elo_rating, right_streak, wrong_streak')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return null;
    return { eloRating: data.elo_rating, rightStreak: data.right_streak, wrongStreak: data.wrong_streak };
  } catch {
    return null;
  }
}

async function upsertRemote(userId: string, state: EloState): Promise<void> {
  try {
    await supabase.from('r1_elo').upsert({
      user_id: userId,
      elo_rating: state.eloRating,
      right_streak: state.rightStreak,
      wrong_streak: state.wrongStreak,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

export async function loadElo(userId: string | null): Promise<EloState> {
  const local = readLocal(userId);
  if (!userId) return local;
  const remote = await fetchRemote(userId);
  if (!remote) return local;
  return {
    eloRating: remote.eloRating,
    rightStreak: remote.rightStreak,
    wrongStreak: remote.wrongStreak,
  };
}

// Record one answer. After 3 consecutive rights: Elo up (expected-win aware) +
// difficulty steps up. After 3 consecutive wrongs: Elo down + difficulty steps
// down. The opposite streak resets on every answer.
export async function recordEloAnswer(
  userId: string | null,
  correct: boolean,
  difficulty: Difficulty,
): Promise<EloStep> {
  const current = readLocal(userId);

  const rightStreak = correct ? current.rightStreak + 1 : 0;
  const wrongStreak = correct ? 0 : current.wrongStreak + 1;

  // Expected score from the player's perspective; harder questions pay more
  const expected = difficulty === 'hard' ? 0.7 : difficulty === 'medium' ? 0.55 : 0.4;
  const delta = Math.round(K_FACTOR * ((correct ? 1 : 0) - expected));

  let eloRating = current.eloRating;
  let stepped: EloStep['stepped'] = null;
  if (rightStreak >= STREAK_THRESHOLD) {
    eloRating = Math.min(MAX_ELO, eloRating + Math.abs(delta) + 8);
    stepped = 'up';
  } else if (wrongStreak >= STREAK_THRESHOLD) {
    eloRating = Math.max(MIN_ELO, eloRating - Math.abs(delta) - 8);
    stepped = 'down';
  }

  const next: EloState = { eloRating, rightStreak: rightStreak % STREAK_THRESHOLD, wrongStreak: wrongStreak % STREAK_THRESHOLD };
  writeLocal(userId, next);
  if (userId) await upsertRemote(userId, next);
  return { ...next, stepped };
}

export function resetElo(userId: string | null): void {
  writeLocal(userId, { eloRating: DEFAULT_ELO, rightStreak: 0, wrongStreak: 0 });
  if (userId) void upsertRemote(userId, { eloRating: DEFAULT_ELO, rightStreak: 0, wrongStreak: 0 });
}
