import { useState } from 'react';
import { ClipboardPlus, AlertCircle, Volume2 } from 'lucide-react';
import { requireRole, getLocalSession, type Role } from '@/security/rbac';
import { checkRateLimit, validateNonEmptyString, validateOptionalString } from '@/security/guards';
import { recordAudit } from '@/security/auditLog';
import { useLanguage } from '@/context/LanguageContext';
import { speak } from '@/lib/speech';

const RATE = { limit: 5, windowMs: 60_000 };

// Content_admin-only manual audit entry. User, role and timestamp are captured
// from the session/clock at insert time — the client cannot type or spoof them.
// Writes go through recordAudit (INSERT only), so the append-only rule holds.
export default function ManualAuditEntry() {
  const { language } = useLanguage();
  const [action, setAction] = useState('');
  const [target, setTarget] = useState('');
  const [notes, setNotes] = useState('');
  const [banner, setBanner] = useState<{ text: string; ok: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  const session = getLocalSession();
  const role: Role = session?.role ?? 'learner';
  const actor = session?.actor || 'unknown';
  const guard = requireRole(role, ['content_admin']);

  const readBanner = () => {
    if (banner) speak(banner.text, language);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    if (!guard.allowed) {
      setBanner({ text: '403 Forbidden — only Content Admin can record manual audit entries.', ok: false });
      return;
    }

    const rl = checkRateLimit('manual-audit-entry', RATE.limit, RATE.windowMs);
    if (!rl.allowed) {
      setBanner({
        text: rl.status === 429
          ? '429 Too Many Requests — wait a minute before adding another entry.'
          : `${rl.status ?? 400} — ${rl.error ?? 'Invalid input'}`,
        ok: false,
      });
      return;
    }

    if (!validateNonEmptyString(action, 100)) {
      setBanner({ text: 'Invalid input — Action is required (max 100 characters).', ok: false });
      return;
    }
    if (!validateNonEmptyString(target, 200)) {
      setBanner({ text: 'Invalid input — Target is required (max 200 characters).', ok: false });
      return;
    }
    if (!validateOptionalString(notes, 500)) {
      setBanner({ text: 'Invalid input — Notes are too long (max 500 characters).', ok: false });
      return;
    }

    setLoading(true);
    try {
      await recordAudit({
        user: actor,
        role,
        action: action.trim(),
        target: target.trim(),
        detail: notes.trim(),
      });
      setBanner({ text: 'Audit entry recorded (append-only).', ok: true });
      setAction('');
      setTarget('');
      setNotes('');
    } catch {
      setBanner({ text: 'Could not record the entry — try again.', ok: false });
    }
    setLoading(false);
  };

  if (!guard.allowed) {
    return (
      <div
        role="alert"
        className="rounded-xl px-3 py-2.5 mt-3"
        style={{ background: 'rgba(232, 93, 93, 0.12)', border: '1px solid #e85d5d' }}
      >
        <p className="text-xs font-semibold" style={{ color: '#e85d5d' }}>
          403 Forbidden — the manual audit log is restricted to Content Admin.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 surface-alt rounded-xl p-3 space-y-2">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
        <ClipboardPlus size={13} className="flex-shrink-0" /> Manual Audit Log Entry
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="min-w-0">
          <label htmlFor="ma-action" className="block text-[11px] text-muted mb-1">Action *</label>
          <input
            id="ma-action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            maxLength={100}
            placeholder="e.g. manual_review"
            className="input-field text-xs"
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="ma-target" className="block text-[11px] text-muted mb-1">Target *</label>
          <input
            id="ma-target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            maxLength={200}
            placeholder="e.g. card-42"
            className="input-field text-xs"
          />
        </div>
      </div>

      <div className="min-w-0">
        <label htmlFor="ma-notes" className="block text-[11px] text-muted mb-1">Notes (optional)</label>
        <input
          id="ma-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          placeholder="Why was this recorded?"
          className="input-field text-xs"
        />
      </div>

      <p className="text-[10px] text-muted">
        Recorded as <span className="font-semibold">{actor}</span> · role {role} · timestamp auto-set on save. Append-only — no edits or deletes.
      </p>

      {banner && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg px-3 py-2"
          style={{
            background: banner.ok ? 'rgba(77, 191, 138, 0.12)' : 'rgba(232, 93, 93, 0.12)',
            border: `1px solid ${banner.ok ? '#4dbf8a' : '#e85d5d'}`,
          }}
        >
          <AlertCircle size={14} className="flex-shrink-0 mt-0.5" style={{ color: banner.ok ? '#4dbf8a' : '#e85d5d' }} />
          <p className="text-[11px] font-semibold min-w-0 flex-1" style={{ color: banner.ok ? '#4dbf8a' : '#e85d5d' }}>
            {banner.text}
          </p>
          <button
            type="button"
            onClick={readBanner}
            aria-label="Read status aloud"
            className="btn-ghost p-1 flex-shrink-0"
          >
            <Volume2 size={13} />
          </button>
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-primary w-full justify-center text-xs disabled:opacity-50">
        <ClipboardPlus size={13} /> Record Entry
      </button>
    </form>
  );
}
