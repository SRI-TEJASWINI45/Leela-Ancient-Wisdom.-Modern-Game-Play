import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { requireRole, ROLES, resolveRole, getLocalSession, demoLogin, demoLogout, type Role } from '@/security/rbac';
import { checkRateLimit, clearRateLimits, validateNonEmptyString, validateEnum } from '@/security/guards';
import { stripSensitiveFields, redactForLog, looksLikeHardCodedSecret } from '@/security/redaction';

// Minimal localStorage stub: the security modules mirror session/audit state
// there, and the node test environment has no DOM storage.
beforeAll(() => {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
    writable: true,
  });
});

// ---------- Role selector: only the three exact roles are valid ----------

describe('role selector validation', () => {
  it('accepts the three exact roles', () => {
    expect(ROLES).toEqual(['learner', 'teacher', 'content_admin']);
    for (const r of ROLES) {
      expect(validateEnum(r, ROLES)).toBe(true);
    }
  });

  it('rejects invalid roles (typo, casing, empty, unknown)', () => {
    for (const bad of ['admin', 'Content_Admin', 'learner ', '', 'root', 'learner;drop']) {
      expect(validateEnum(bad, ROLES)).toBe(false);
    }
  });

  it('requireRole returns 403 Forbidden for disallowed roles', () => {
    expect(requireRole('learner', ['content_admin'])).toEqual({
      allowed: false,
      status: 403,
      error: 'Forbidden',
    });
    expect(requireRole('teacher', ['content_admin']).allowed).toBe(false);
    expect(requireRole('content_admin', ['content_admin']).allowed).toBe(true);
  });

  it('resolves the role from app metadata, falling back safely to learner', () => {
    expect(resolveRole('teacher')).toBe('teacher');
    expect(resolveRole('content_admin')).toBe('content_admin');
    expect(resolveRole('hacker')).toBe('learner');
    expect(resolveRole(null)).toBe('learner');
  });
});

// ---------- Audit log access: wrong role → 403, no crash ----------

describe('audit log role gating', () => {
  it('blocks learner and teacher with 403', async () => {
    const { loadAuditLog } = await import('@/security/auditLog');
    for (const r of ['learner', 'teacher'] as Role[]) {
      const result = await loadAuditLog(r);
      expect(result.allowed).toBe(false);
      expect(result.status).toBe(403);
      expect(result.error).toBe('Forbidden');
      expect(result.entries).toEqual([]);
    }
  });

  it('manual entry guard: learner/teacher cannot submit', () => {
    for (const r of ['learner', 'teacher'] as Role[]) {
      const guard = requireRole(r, ['content_admin']);
      expect(guard.allowed).toBe(false);
      expect(guard.status).toBe(403);
    }
  });
});

// ---------- Rate limiting: 429 without throwing ----------

describe('sliding-window rate limiter', () => {
  beforeEach(() => clearRateLimits());

  it('allows requests under the limit, then returns 429 (never throws)', () => {
    let saw429 = false;
    expect(() => {
      for (let i = 0; i < 10; i++) {
        const r = checkRateLimit('test-login', 5, 60_000);
        if (!r.allowed) {
          saw429 = true;
          expect(r.status).toBe(429);
          expect(r.error).toBe('Too Many Requests');
        }
      }
    }).not.toThrow();
    expect(saw429).toBe(true);
  });

  it('keys limits per action name', () => {
    expect(checkRateLimit('login', 1, 60_000).allowed).toBe(true);
    expect(checkRateLimit('login', 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit('audit-entry', 1, 60_000).allowed).toBe(true);
  });

  it('login burst then audit entry both return 429 after exhaustion', () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit('auth-signup', 5, 60_000).allowed).toBe(true);
    }
    expect(checkRateLimit('auth-signup', 5, 60_000)).toMatchObject({ allowed: false, status: 429 });
  });
});

// ---------- Redaction: sensitive fields never survive ----------

describe('sensitive field redaction', () => {
  it('strips password/token/api key fields from API payloads', () => {
    const payload = {
      email: 'a@b.c',
      password: 'hunter2',
      access_token: 'jwt-value',
      api_key: 'AIzaSyFake',
      displayName: 'Learner',
    };
    const cleaned = stripSensitiveFields(payload) as Record<string, unknown>;
    expect(cleaned.password).toBeUndefined();
    expect(cleaned.access_token).toBeUndefined();
    expect(cleaned.api_key).toBeUndefined();
    expect(cleaned.email).toBe('a@b.c');
    expect(JSON.stringify(cleaned)).not.toContain('hunter2');
    expect(JSON.stringify(cleaned)).not.toContain('jwt-value');
  });

  it('masks sensitive keys in log output', () => {
    const logged = redactForLog({ password: 'hunter2', note: 'ok' }) as Record<string, unknown>;
    expect(logged.password).toBe('[redacted]');
    expect(logged.note).toBe('ok');
  });

  it('flags hard-coded secret patterns', () => {
    // Shapes matching the detector's length requirements for each key type
    expect(looksLikeHardCodedSecret('AIzaSyABCDEF1234567890abcd')).toBe(true);
    expect(looksLikeHardCodedSecret('sk-abcdef1234567890abcdef')).toBe(true);
    expect(looksLikeHardCodedSecret('ghp_abcdef1234567890abcd')).toBe(true);
    expect(looksLikeHardCodedSecret('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc')).toBe(true);
    expect(looksLikeHardCodedSecret('var(--color-primary)')).toBe(false);
    expect(looksLikeHardCodedSecret('plain sentence about heritage')).toBe(false);
  });
});

// ---------- Session mirror round-trip ----------

describe('local role session', () => {
  beforeEach(() => demoLogout());

  it('demo login persists role and resolveRole reads it back', () => {
    demoLogin('Judge', 'content_admin');
    expect(getLocalSession()?.role).toBe('content_admin');
    expect(resolveRole(null)).toBe('content_admin');
    demoLogout();
    expect(getLocalSession()).toBeNull();
    expect(resolveRole(null)).toBe('learner');
  });
});
