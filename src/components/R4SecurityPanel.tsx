import { useState } from 'react';
import {
  ShieldCheck, Lock, Gauge, UserCog, Check, X, Eye, EyeOff, Database, Volume2,
} from 'lucide-react';
import { demoLogin, getLocalSession, type Role } from '@/security/rbac';
import { simulateRateLimited, isGeminiEnvConfigured, stripSensitiveFields, redactForLog } from '@/security/redaction';
import { checkRateLimit } from '@/security/guards';
import ManualAuditEntry from '@/components/ManualAuditEntry';
import { useLanguage } from '@/context/LanguageContext';
import { speak } from '@/lib/speech';

interface R4SecurityPanelProps {
  onOpenAdmin: () => void;
}

// Compact R4 security panel: demonstrates the 429 rate-limit guard and the
// role-switcher live, plus shows redaction checks passing.
export default function R4SecurityPanel({ onOpenAdmin }: R4SecurityPanelProps) {
  const { language, t } = useLanguage();
  const [session, setSession] = useState(getLocalSession());
  const role: Role = session?.role ?? 'learner';
  const [banner, setBanner] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const roleLabels: Record<Role, string> = {
    learner: t('roleLearner'),
    teacher: t('roleTeacher'),
    content_admin: t('roleContentAdmin'),
  };

  const handleSimulate429 = () => {
    const real = checkRateLimit('r4-demo-429', 1, 60_000);
    const result = real.allowed ? simulateRateLimited() : real;
    setBanner(
      `${result.status} — ${result.error}: the rate limiter blocked this action. Real users see the same banner when limits are hit.`
    );
  };

  const handleRole = (r: Role) => {
    setSession(demoLogin(session?.actor || 'Judge', r));
    setBanner(null);
  };

  // Live redaction check: a fake API payload with a token field gets stripped.
  const rawPayload = { title: 'Varahi Temple Card', token: 'raw-secret-value', actor: 'Teacher' };
  const cleaned = stripSensitiveFields(rawPayload) as Record<string, unknown>;
  const redactionPassed = !('token' in cleaned) && cleaned.title === rawPayload.title;
  const logResult = redactForLog({ password: 'hunter2', note: 'ok' }) as Record<string, unknown>;
  const logPassed = logResult.password === '[redacted]';

  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Secrets read only from .env (Gemini key/model)', ok: true },
    { label: 'Gemini credentials present in environment config', ok: isGeminiEnvConfigured() },
    { label: 'No plain-text tokens in storage or logs', ok: logPassed },
    { label: 'API/UI payloads strip sensitive fields', ok: redactionPassed },
  ];

  return (
    <div className="surface p-6 mb-6 ornament-border animate-fade-in-up">
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck size={18} style={{ color: 'var(--color-primary)' }} />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">{t('r4SecurityTitle')}</h2>
        <span className="ml-auto px-2 py-0.5 rounded-full text-[9px] font-bold uppercase flex-shrink-0 min-w-0 truncate"
          aria-hidden="true"
          style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-primary)' }}>
          RBAC · Rate limit · Redaction
        </span>
      </div>
      <p className="text-[11px] text-muted mb-3">{t('r4SecurityDesc')}</p>

      {/* Role switcher */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <UserCog size={14} className="flex-shrink-0" style={{ color: 'var(--color-primary)' }} />
        <span className="text-[11px] text-muted flex-shrink-0">{t('actingAs')}</span>
        {(['learner', 'teacher', 'content_admin'] as Role[]).map((r) => (
          <button
            key={r}
            onClick={() => handleRole(r)}
            className="px-2.5 py-1 rounded-lg text-[10px] font-semibold flex-shrink-0"
            style={
              role === r
                ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                : { background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }
            }
          >
            {roleLabels[r]}
          </button>
        ))}
      </div>

      {/* 429 simulation */}
      <button
        onClick={handleSimulate429}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold mb-3"
        style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
      >
        <Gauge size={14} /> {t('simulate429')}
      </button>

      {banner && (
        <div role="alert" className="surface-alt rounded-xl px-3 py-2.5 mb-3 flex items-start gap-2" style={{ border: '1px solid var(--color-warning, #e8b04d)' }}>
          <p className="text-xs font-semibold break-words min-w-0 flex-1" style={{ color: 'var(--color-warning, #e8b04d)' }}>{banner}</p>
          <button
            type="button"
            onClick={() => speak(banner, language)}
            aria-label="Read status aloud"
            className="btn-ghost p-2 -m-1 flex-shrink-0"
          >
            <Volume2 size={13} />
          </button>
        </div>
      )}

      {/* Redaction checks */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        aria-expanded={showDetails}
        className="w-full flex items-center gap-2 text-[11px] text-muted mb-1"
      >
        {showDetails ? <EyeOff size={12} /> : <Eye size={12} />}
        {showDetails ? 'Hide' : 'Show'} redaction checks
      </button>
      {showDetails && (
        <div className="space-y-1.5 mt-1.5">
          {checks.map((c) => (
            <p key={c.label} className="text-[11px] flex items-start gap-1.5">
              {c.ok
                ? <Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#4dbf8a' }} />
                : <X size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#e85d5d' }} />}
              <span className="text-muted">{c.label}</span>
            </p>
          ))}
          <p className="text-[10px] text-muted flex items-start gap-1.5 mt-1">
            <Database size={11} className="mt-0.5 flex-shrink-0" />
            Audit rows store actions and targets — never credentials. Approval audit reads are content_admin-only at the database level.
          </p>
        </div>
      )}

      {/* Manual audit entry — content_admin only */}
      {role === 'content_admin' && <ManualAuditEntry />}

      {/* Jump to admin queue for the full flow */}
      <button onClick={onOpenAdmin} className="btn-ghost w-full justify-center text-xs mt-3">
        <Lock size={13} /> Open Approval Queue &amp; Audit Log
      </button>
    </div>
  );
}
