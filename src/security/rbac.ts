// R4: Role-based access control — roles, session helper with demo login, and
// a guard for role-gated actions. Role state lives in app_metadata on the
// Supabase user when present; demo login lets judges try each role locally.

export type Role = 'learner' | 'teacher' | 'content_admin';

export const ROLES: Role[] = ['learner', 'teacher', 'content_admin'];

export interface GuardResult {
  allowed: boolean;
  status?: number;
  error?: string;
}

const OK: GuardResult = { allowed: true };

const LS_KEY = 'leela-r4-session';

export interface RbacSession {
  actor: string;
  role: Role;
  isDemo: boolean;
  at: string;
}

// ---------- Session (demo login / role switcher) ----------

function readLocalSession(): RbacSession | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as RbacSession) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(session: RbacSession | null): void {
  try {
    if (session) localStorage.setItem(LS_KEY, JSON.stringify(session));
    else localStorage.removeItem(LS_KEY);
  } catch {
    // storage blocked — session stays in memory only
  }
}

// Prefer the Supabase user's app_metadata role (server-authoritative when an
// admin has set it); fall back to the local demo session; default learner.
export function resolveRole(appMetadataRole: string | null | undefined): Role {
  if (appMetadataRole && ROLES.includes(appMetadataRole as Role)) {
    return appMetadataRole as Role;
  }
  const local = readLocalSession();
  if (local && ROLES.includes(local.role)) return local.role;
  return 'learner';
}

export function getLocalSession(): RbacSession | null {
  const s = readLocalSession();
  return s && ROLES.includes(s.role) ? s : null;
}

// Demo login: switch the local session into a role without a real account.
export function demoLogin(actor: string, role: Role): RbacSession {
  const session: RbacSession = {
    actor: actor.trim() || `Demo ${role}`,
    role,
    isDemo: true,
    at: new Date().toISOString(),
  };
  writeLocalSession(session);
  return session;
}

export function demoLogout(): void {
  writeLocalSession(null);
}

// ---------- Guard ----------

// Returns { allowed: true } when the role may act, otherwise
// { allowed: false, status: 403, error: 'Forbidden' }.
export function requireRole(currentRole: Role, allowed: Role[]): GuardResult {
  if (allowed.includes(currentRole)) return OK;
  return { allowed: false, status: 403, error: 'Forbidden' };
}

export const isTeacher = (role: Role): boolean => role === 'teacher' || role === 'content_admin';
export const isContentAdmin = (role: Role): boolean => role === 'content_admin';
