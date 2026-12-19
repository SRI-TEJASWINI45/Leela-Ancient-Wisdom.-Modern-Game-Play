// R4: unified audit trail. Records { user, role, action, target, timestamp }
// for critical actions (login/role switch, card upload, approve/reject, score
// export) to Supabase with a localStorage mirror; reading is content_admin
// only, enforced here and again at the database level.

import { supabase } from '@/lib/supabase';
import { requireRole, type Role, type GuardResult } from '@/security/rbac';

export interface AuditEntry {
  id: string;
  user: string;
  role: Role | null;
  action: string;
  target: string;
  detail: string;
  timestamp: string;
}

const LS_KEY = 'leela-r4-audit-log';
const MAX_LOCAL = 200;

export const AUDIT_ACTIONS = {
  login: 'login',
  roleSwitch: 'role_switch',
  cardUpload: 'card_upload',
  cardApprove: 'approve_card',
  cardReject: 'reject_card',
  scoreExport: 'score_export',
} as const;

function readLocal(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as AuditEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(entries: AuditEntry[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(entries.slice(0, MAX_LOCAL)));
  } catch {
    // storage blocked — mirror only, never fatal
  }
}

export async function recordAudit(input: {
  user: string;
  role: Role | null;
  action: string;
  target?: string;
  detail?: string;
}): Promise<void> {
  const entry: AuditEntry = {
    id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    user: input.user,
    role: input.role,
    action: input.action,
    target: input.target ?? '',
    detail: input.detail ?? '',
    timestamp: new Date().toISOString(),
  };
  writeLocal([entry, ...readLocal()]);
  try {
    await supabase.from('r3_audit_log').insert({
      actor: entry.user,
      role: entry.role,
      action: entry.action,
      target: entry.target,
      detail: entry.detail,
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

// content_admin only. The table denies direct SELECT (insert-only RLS); reads
// flow through the role-checked read_audit_log RPC, merged with the mirror.
export async function loadAuditLog(role: Role): Promise<GuardResult & { entries: AuditEntry[] }> {
  const guard = requireRole(role, ['content_admin']);
  if (!guard.allowed) return { ...guard, entries: [] };

  const local = readLocal();
  try {
    const { data, error } = await supabase.rpc('read_audit_log');
    if (!error && Array.isArray(data)) {
      const remote: AuditEntry[] = data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        user: String(r.actor || ''),
        role: (r.role as Role | null) ?? null,
        action: String(r.action || ''),
        target: String(r.target || ''),
        detail: String(r.detail || ''),
        timestamp: String(r.created_at || ''),
      }));
      const byId = new Map<string, AuditEntry>();
      for (const e of [...local, ...remote]) byId.set(e.id, e);
      const merged = [...byId.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      writeLocal(merged);
      return { allowed: true, entries: merged.slice(0, 100) };
    }
  } catch {
    // remote read failed — fall back to the local mirror
  }
  return { allowed: true, entries: local.slice(0, 100) };
}
