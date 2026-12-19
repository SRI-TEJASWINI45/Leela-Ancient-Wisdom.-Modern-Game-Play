// R3: Teacher content card upload + approval gate. Teacher-submitted cards get
// status 'pending_approval'; only 'approved' cards ever reach learners.
// Writes through to Supabase when signed in; always mirrors to localStorage.

import { supabase } from '@/lib/supabase';
import { normalizeCard, type ContentCard } from '@/engine/contentCards';
import { requireRole, type Role, type GuardResult } from '@/security/rbac';

export type TeacherCardStatus = 'pending_approval' | 'approved' | 'rejected';

export interface TeacherCard {
  id: string;
  title: string;
  topic: string;
  sourceText: string;
  facts: Array<{ claim: string; citation: string }>;
  status: TeacherCardStatus;
  submittedBy: string;
  createdAt: string;
  updatedAt: string;
}

const LS_KEY = 'leela-r3-teacher-cards';

function readLocal(): TeacherCard[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as TeacherCard[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(cards: TeacherCard[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(cards));
  } catch {
    // storage full or blocked — ignore
  }
}

async function fetchRemote(): Promise<TeacherCard[] | null> {
  try {
    const { data, error } = await supabase
      .from('r3_teacher_cards')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return null;
    return data.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      title: String(r.title),
      topic: String(r.topic),
      sourceText: String(r.source_text || ''),
      facts: Array.isArray(r.facts)
        ? (r.facts as Array<{ claim?: string; citation?: string }>).map((f) => ({
            claim: String(f.claim || ''),
            citation: String(f.citation || ''),
          }))
        : [],
      status: r.status as TeacherCardStatus,
      submittedBy: String(r.submitted_by || 'Teacher'),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  } catch {
    return null;
  }
}

async function upsertRemote(card: TeacherCard): Promise<void> {
  try {
    await supabase.from('r3_teacher_cards').upsert({
      id: card.id,
      title: card.title,
      topic: card.topic,
      source_text: card.sourceText,
      facts: card.facts,
      status: card.status,
      submitted_by: card.submittedBy,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

export async function loadTeacherCards(): Promise<TeacherCard[]> {
  const local = readLocal();
  const remote = await fetchRemote();
  if (!remote) return local;
  const byId = new Map<string, TeacherCard>();
  for (const c of [...local, ...remote]) byId.set(c.id, c);
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function submitTeacherCard(input: {
  title: string;
  topic: string;
  sourceText: string;
  facts: Array<{ claim: string; citation: string }>;
  submittedBy: string;
}): Promise<TeacherCard> {
  const now = new Date().toISOString();
  const card: TeacherCard = {
    id: `tc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    topic: input.topic.trim() || 'Heritage',
    sourceText: input.sourceText.trim(),
    facts: input.facts.filter((f) => f.claim.trim()),
    status: 'pending_approval',
    submittedBy: input.submittedBy.trim() || 'Teacher',
    createdAt: now,
    updatedAt: now,
  };
  writeLocal([card, ...readLocal()]);
  await upsertRemote(card);
  return card;
}

// Approve/reject is privileged: teacher or content_admin only. Wrong roles get
// { allowed: false, status: 403, error: 'Forbidden' } and nothing is changed.
export async function setTeacherCardStatus(
  id: string,
  status: TeacherCardStatus,
  role: Role,
  actor = 'Teacher'
): Promise<GuardResult> {
  const guard = requireRole(role, ['teacher', 'content_admin']);
  if (!guard.allowed) return guard;

  const local = readLocal();
  const idx = local.findIndex((c) => c.id === id);
  if (idx >= 0) {
    local[idx] = { ...local[idx], status, updatedAt: new Date().toISOString() };
    writeLocal(local);
    await upsertRemote(local[idx]);
  } else {
    // Card only exists remotely (e.g. cleared localStorage): fetch, patch, persist
    const remote = await fetchRemote();
    const card = remote?.find((c) => c.id === id);
    if (card) {
      const updated = { ...card, status, updatedAt: new Date().toISOString() };
      writeLocal([updated, ...readLocal()]);
      await upsertRemote(updated);
    }
  }
  await recordAudit({
    actor,
    action: status === 'approved' ? 'approve_card' : 'reject_card',
    target: id,
  });
  return { allowed: true };
}

// ---------- Audit log (R4) ----------

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  at: string;
}

const AUDIT_LS_KEY = 'leela-r4-audit-log';

function readLocalAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_LS_KEY);
    return raw ? (JSON.parse(raw) as AuditEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAudit(entries: AuditEntry[]): void {
  try {
    localStorage.setItem(AUDIT_LS_KEY, JSON.stringify(entries.slice(0, 200)));
  } catch {
    // storage full or blocked — ignore
  }
}

export async function recordAudit(input: {
  actor: string;
  action: string;
  target: string;
  detail?: string;
}): Promise<void> {
  const entry: AuditEntry = {
    id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor: input.actor,
    action: input.action,
    target: input.target,
    detail: input.detail || '',
    at: new Date().toISOString(),
  };
  writeLocalAudit([entry, ...readLocalAudit()]);
  try {
    await supabase.from('r3_audit_log').insert({
      actor: entry.actor,
      action: entry.action,
      target: entry.target,
      detail: entry.detail,
    });
  } catch {
    // remote write failed — local mirror already saved
  }
}

// content_admin only: merge the local mirror with the remote log (read via the
// role-checked RPC, since the table itself denies direct SELECT).
export async function loadAuditLog(role: Role): Promise<GuardResult & { entries: AuditEntry[] }> {
  const guard = requireRole(role, ['content_admin']);
  if (!guard.allowed) return { ...guard, entries: [] };

  const local = readLocalAudit();
  try {
    const { data, error } = await supabase.rpc('read_audit_log');
    if (!error && Array.isArray(data)) {
      const remote: AuditEntry[] = data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        actor: String(r.actor || ''),
        action: String(r.action || ''),
        target: String(r.target || ''),
        detail: String(r.detail || ''),
        at: String(r.created_at || ''),
      }));
      const byId = new Map<string, AuditEntry>();
      for (const e of [...local, ...remote]) byId.set(e.id, e);
      const merged = [...byId.values()].sort((a, b) => b.at.localeCompare(a.at));
      writeLocalAudit(merged);
      return { allowed: true, entries: merged.slice(0, 100) };
    }
  } catch {
    // remote read failed — fall back to the local mirror
  }
  return { allowed: true, entries: local.slice(0, 100) };
}

// Approval gate: convert an approved teacher card into a learner-playable
// ContentCard. Learner code should call this via getPlayableTeacherCards only.
export function teacherCardToContentCard(card: TeacherCard): ContentCard {
  return normalizeCard({
    id: card.id,
    title: card.title,
    topic: card.topic,
    status: card.status,
    source_text: card.sourceText || undefined,
    facts: card.facts.map((f, i) => ({
      id: `f${i + 1}`,
      claim: f.claim,
      citation: f.citation || card.title,
    })),
  });
}

export function getPlayableTeacherCards(cards: TeacherCard[]): ContentCard[] {
  return cards
    .filter((c) => c.status === 'approved')
    .map(teacherCardToContentCard);
}
