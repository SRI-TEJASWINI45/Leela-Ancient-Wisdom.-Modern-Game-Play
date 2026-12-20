import { useState, useMemo } from 'react';
import { runBatchAudit, isGeminiConfigured, type BatchAudit } from '@/engine/r2FactChecker';
import { guardedRunBatchAudit } from '@/security/actionGuards';
import { fallbackCards } from '@/engine/contentCards';
import { useLanguage } from '@/context/LanguageContext';
import { speak } from '@/lib/speech';
import {
  ArrowLeft,
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  Download,
  Users,
  Loader2,
  FileText,
  Sparkles,
  Volume2,
} from 'lucide-react';

interface R2LabProps {
  onBack: () => void;
}

type RunState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; audit: BatchAudit }
  | { status: 'error'; message: string };

const REVIEWER_TARGET = 0.9;

export default function R2Lab({ onBack }: R2LabProps) {
  const { language, t } = useLanguage();
  const [sourceText, setSourceText] = useState(fallbackCards[0].source_text || '');
  const [run, setRun] = useState<RunState>({ status: 'idle' });
  const [reviewerAccuracy, setReviewerAccuracy] = useState('');

  const reviewerPct = useMemo(() => {
    const n = parseFloat(reviewerAccuracy);
    return Number.isFinite(n) ? n : null;
  }, [reviewerAccuracy]);

  const geminiOn = isGeminiConfigured();

  const handleRun = async () => {
    if (run.status === 'running') return;
    const guard = guardedRunBatchAudit(sourceText);
    if (!guard.allowed) {
      setRun({ status: 'error', message: `${guard.status} — ${guard.error === 'Too Many Requests' ? t('r2Banner429') : t('r2Banner400')}` });
      return;
    }
    setRun({ status: 'running' });
    try {
      const audit = await runBatchAudit(sourceText, 50);
      setRun({ status: 'done', audit });
    } catch (e) {
      setRun({ status: 'error', message: e instanceof Error ? e.message : 'Audit failed' });
    }
  };

  const handleDownloadCsv = () => {
    if (run.status !== 'done') return;
    const blob = new Blob([run.audit.logCsv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'r2-fact-check-audit.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const firstRejected = useMemo(() => {
    if (run.status !== 'done') return null;
    const lines = run.audit.logCsv.split('\n').slice(1);
    for (const line of lines) {
      if (line.includes('rejected')) return line;
    }
    return null;
  }, [run]);

  const stats = run.status === 'done' ? run.audit : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="btn-ghost p-2">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>R2 Fact-Check Lab</h1>
          <p className="text-xs text-muted">Generate 50 items from source, audit grounding</p>
        </div>
        <div className="ml-auto">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide"
            style={{
              background: 'var(--color-surface-alt)',
              border: '1px solid var(--color-border)',
              color: geminiOn ? 'var(--color-success)' : 'var(--color-text-muted)',
            }}
          >
            <Sparkles size={11} />
            {geminiOn ? 'Gemini live' : 'Offline mode'}
          </span>
        </div>
      </div>

      {/* Source input */}
      <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
        <div className="flex items-center gap-2 mb-2">
          <FileText size={14} className="text-muted" />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Source Text</p>
        </div>
        <textarea
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          rows={5}
          placeholder="Paste validated source text here — every generated item must be grounded in this text."
          className="w-full surface-alt rounded-xl p-3 text-sm resize-y outline-none focus:ring-1"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-muted">{sourceText.trim().split(/\s+/).filter(Boolean).length} words</p>
          <button
            onClick={handleRun}
            disabled={!sourceText.trim() || run.status === 'running'}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
            style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}
          >
            {run.status === 'running' ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Auditing…
              </>
            ) : (
              <>
                <FlaskConical size={15} /> Run 50-Item Check
              </>
            )}
          </button>
        </div>
      </div>

      {run.status === 'error' && (
        <div role="alert" className="surface p-4 mb-4 flex items-start gap-2" style={{ border: `1px solid ${run.message.startsWith('400') || run.message.startsWith('429') ? 'var(--color-warning, #e8b04d)' : 'var(--color-error)'}` }}>
          <p className="text-sm font-semibold break-words min-w-0 flex-1" style={{ color: run.message.startsWith('400') || run.message.startsWith('429') ? 'var(--color-warning, #e8b04d)' : 'var(--color-error)' }}>
            {run.message}
          </p>
          <button
            type="button"
            onClick={() => speak(run.message, language)}
            aria-label="Read status aloud"
            className="btn-ghost p-2 -m-1 flex-shrink-0"
          >
            <Volume2 size={15} />
          </button>
        </div>
      )}

      {/* Results */}
      {stats && (
        <>
          {/* Stats row */}
          <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Generated</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-text)' }}>{stats.total}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Accepted</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-success)' }}>{stats.accepted}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Rejected</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-error)' }}>{stats.rejected}</p>
              </div>
            </div>

            {/* Rejection rate bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] text-muted uppercase tracking-wide">Rejection Rate</p>
                <p
                  className="text-sm font-bold"
                  style={{ color: stats.rejectionRate > 0.5 ? 'var(--color-error)' : 'var(--color-primary)' }}
                >
                  {(stats.rejectionRate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
                <div
                  className="h-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, stats.rejectionRate * 100)}%`,
                    background: stats.rejectionRate > 0.5 ? 'var(--color-error)' : 'var(--color-primary)',
                  }}
                />
              </div>
            </div>

            {/* CSV export */}
            <button
              onClick={handleDownloadCsv}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: 'var(--color-surface-alt)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              <Download size={15} /> Export audit log (CSV)
            </button>
          </div>

          {/* Example rejected item */}
          {firstRejected && (
            <div className="surface p-4 mb-4 animate-fade-in-up">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert size={15} style={{ color: 'var(--color-error)' }} />
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Sample Rejected Item</p>
              </div>
              <pre
                className="text-xs whitespace-pre-wrap break-words font-mono leading-relaxed"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {firstRejected}
              </pre>
            </div>
          )}

          {/* Two-reviewer accuracy */}
          <div className="surface p-4 mb-4 animate-fade-in-up">
            <div className="flex items-center gap-2 mb-2">
              <Users size={15} style={{ color: 'var(--color-primary)' }} />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Two-Reviewer Accuracy</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={reviewerAccuracy}
                onChange={(e) => setReviewerAccuracy(e.target.value)}
                placeholder="e.g. 93.5"
                className="surface-alt rounded-xl px-3 py-2 text-sm w-32 outline-none"
                style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
              />
              <span className="text-xs text-muted">% agreement on 50 items — target ≥ 90%</span>
            </div>
            {reviewerPct !== null && (
              <div className="mt-3 flex items-center gap-2">
                <ShieldCheck
                  size={16}
                  style={{ color: reviewerPct >= REVIEWER_TARGET * 100 ? 'var(--color-success)' : 'var(--color-warning)' }}
                />
                <p
                  className="text-sm font-semibold"
                  style={{ color: reviewerPct >= REVIEWER_TARGET * 100 ? 'var(--color-success)' : 'var(--color-warning)' }}
                >
                  {reviewerPct >= REVIEWER_TARGET * 100
                    ? 'Meets the ≥ 90% accuracy target'
                    : `Below target — needs ${(REVIEWER_TARGET * 100 - reviewerPct).toFixed(1)} more points`}
                </p>
              </div>
            )}
          </div>

          {/* Accepted items preview */}
          {stats.items.length > 0 && (
            <div className="surface p-4 animate-fade-in-up">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Accepted Items ({stats.items.length})
              </p>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {stats.items.slice(0, 10).map((item) => (
                  <div key={item.id} className="surface-alt rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-medium" style={{ color: 'var(--color-text)' }}>{item.question}</p>
                      <span
                        className="ml-2 flex-shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                        style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}
                      >
                        {item.difficulty}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted truncate">{item.citation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
