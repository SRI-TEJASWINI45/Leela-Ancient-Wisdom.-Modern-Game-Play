// R4 part 2: wrappers that bind validation + rate limiting to the R1/R2/R3
// action entry points so validation errors, 403s, and 429s return as guard
// results (never thrown), letting screens render clean banners.

import {
  checkRateLimit, validateNonEmptyString, validateEnum, validateOptionalString,
  OK, VALIDATION_FAILED, FORBIDDEN,
  MAX_SOURCE_LENGTH, MAX_CLAIMS,
  type GuardResult,
} from '@/security/guards';
import { requireRole, type Role } from '@/security/rbac';

export interface WrappedResult<T = undefined> extends GuardResult {
  value?: T;
}

function wrap(guard: GuardResult, value?: undefined): { allowed: false; status?: number; error?: string };
function wrap<T>(guard: GuardResult, value: T): { allowed: true; value: T };
function wrap(guard: GuardResult, value?: unknown): WrappedResult {
  if (!guard.allowed) return { allowed: false, status: guard.status, error: guard.error };
  return { allowed: true, value } as WrappedResult;
}

// ---------- R1: Elo answer (Quiz Race) ----------

export const RATE_ELO_ANSWER = { key: 'r1-elo-answer', limit: 60, windowMs: 60_000 };
export const RATE_SIMULATE = { key: 'r1-elo-simulate', limit: 6, windowMs: 60_000 };

export type Difficulty = 'easy' | 'medium' | 'hard';

export function guardedRecordEloAnswer(
  correct: boolean,
  difficulty: Difficulty
): WrappedResult {
  if (!checkRateLimit(RATE_ELO_ANSWER.key, RATE_ELO_ANSWER.limit, RATE_ELO_ANSWER.windowMs).allowed) {
    return wrap({ allowed: false, status: 429, error: 'Too Many Requests' });
  }
  if (typeof correct !== 'boolean') return wrap(VALIDATION_FAILED);
  if (!validateEnum(difficulty, ['easy', 'medium', 'hard'] as const)) return wrap(VALIDATION_FAILED);
  return wrap(OK);
}

export function guardedSimulate(): WrappedResult {
  if (!checkRateLimit(RATE_SIMULATE.key, RATE_SIMULATE.limit, RATE_SIMULATE.windowMs).allowed) {
    return wrap({ allowed: false, status: 429, error: 'Too Many Requests' });
  }
  return wrap(OK);
}

// ---------- R2: batch audit ----------

export const RATE_R2_AUDIT = { key: 'r2-audit', limit: 5, windowMs: 60_000 };

export function guardedRunBatchAudit(sourceText: unknown): WrappedResult {
  if (!checkRateLimit(RATE_R2_AUDIT.key, RATE_R2_AUDIT.limit, RATE_R2_AUDIT.windowMs).allowed) {
    return wrap({ allowed: false, status: 429, error: 'Too Many Requests' });
  }
  if (!validateNonEmptyString(sourceText, MAX_SOURCE_LENGTH)) return wrap(VALIDATION_FAILED);
  return wrap(OK);
}

// ---------- R3: teacher card submit + approve/reject + audit view ----------

export const RATE_R3_SUBMIT = { key: 'r3-submit', limit: 5, windowMs: 60_000 };

export function guardedSubmitTeacherCard(input: {
  title: unknown;
  topic: unknown;
  sourceText: unknown;
  facts: unknown;
}): GuardResult {
  if (!checkRateLimit(RATE_R3_SUBMIT.key, RATE_R3_SUBMIT.limit, RATE_R3_SUBMIT.windowMs).allowed) {
    return { allowed: false, status: 429, error: 'Too Many Requests' };
  }
  if (!validateNonEmptyString(input.title, 200)) return VALIDATION_FAILED;
  if (!validateOptionalString(input.topic, 120)) return VALIDATION_FAILED;
  if (!validateOptionalString(input.sourceText, MAX_SOURCE_LENGTH)) return VALIDATION_FAILED;
  if (!Array.isArray(input.facts) || input.facts.length > MAX_CLAIMS) return VALIDATION_FAILED;
  for (const f of input.facts) {
    if (
      typeof f !== 'object' || f === null ||
      !validateNonEmptyString((f as { claim?: unknown }).claim, 500)
    ) {
      return VALIDATION_FAILED;
    }
  }
  return OK;
}

export const RATE_R3_REVIEW = { key: 'r3-review', limit: 20, windowMs: 60_000 };

export function guardedSetTeacherCardStatus(id: unknown, status: unknown, role: Role): GuardResult {
  if (!checkRateLimit(RATE_R3_REVIEW.key, RATE_R3_REVIEW.limit, RATE_R3_REVIEW.windowMs).allowed) {
    return { allowed: false, status: 429, error: 'Too Many Requests' };
  }
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) return VALIDATION_FAILED;
  if (!validateEnum(status, ['pending_approval', 'approved', 'rejected'] as const)) return VALIDATION_FAILED;
  const rbac = requireRole(role, ['teacher', 'content_admin']);
  if (!rbac.allowed) return FORBIDDEN;
  return OK;
}

export const RATE_R3_AUDIT_VIEW = { key: 'r3-audit-view', limit: 10, windowMs: 60_000 };

export function guardedLoadAuditLog(role: Role): GuardResult {
  if (!checkRateLimit(RATE_R3_AUDIT_VIEW.key, RATE_R3_AUDIT_VIEW.limit, RATE_R3_AUDIT_VIEW.windowMs).allowed) {
    return { allowed: false, status: 429, error: 'Too Many Requests' };
  }
  const rbac = requireRole(role, ['content_admin']);
  if (!rbac.allowed) return FORBIDDEN;
  return OK;
}
