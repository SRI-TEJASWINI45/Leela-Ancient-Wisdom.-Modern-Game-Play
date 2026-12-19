// R4: strict input validation + sliding-window rate limiter, shared by R1/R2/R3
// action wrappers. Every rejection returns a guard-style result instead of
// throwing, so callers can render a clean banner (400/403/429) without crashes.

export interface GuardResult {
  allowed: boolean;
  status?: number;
  error?: string;
}

export const OK: GuardResult = { allowed: true };

export const VALIDATION_FAILED: GuardResult = { allowed: false, status: 400, error: 'Invalid input' };
export const TOO_MANY: GuardResult = { allowed: false, status: 429, error: 'Too Many Requests' };
export const FORBIDDEN: GuardResult = { allowed: false, status: 403, error: 'Forbidden' };

// ---------- Validation ----------

export const MAX_SOURCE_LENGTH = 20000; // R2 source text
export const MAX_TEXT_LENGTH = 5000; // titles, topics, generic fields
export const MAX_CLAIMS = 100; // teacher card facts

export function validateNonEmptyString(value: unknown, maxLength = MAX_TEXT_LENGTH): boolean {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

export function validateOptionalString(value: unknown, maxLength = MAX_TEXT_LENGTH): boolean {
  if (value === undefined || value === null || value === '') return true;
  return typeof value === 'string' && value.length <= maxLength;
}

export function validateEnum<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

export function validateScore(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10;
}

// ---------- Sliding-window rate limiter ----------

interface Window {
  timestamps: number[];
}

const windows = new Map<string, Window>();

export function clearRateLimits(): void {
  windows.clear();
}

// Returns OK while the key stays under `limit` events in the last `windowMs`;
// TOO_MANY once exceeded. Old timestamps are pruned on each call.
export function checkRateLimit(key: string, limit: number, windowMs: number): GuardResult {
  const now = Date.now();
  const win = windows.get(key) ?? { timestamps: [] };
  win.timestamps = win.timestamps.filter((t) => now - t < windowMs);
  if (win.timestamps.length >= limit) {
    windows.set(key, win);
    return TOO_MANY;
  }
  win.timestamps.push(now);
  windows.set(key, win);
  return OK;
}
