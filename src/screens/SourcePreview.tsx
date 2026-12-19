import { useMemo, useState } from 'react';
import {
  ArrowLeft, FlaskConical, FileText, Check, X, Zap, Grid3X3, Clock,
  Timer, ShieldAlert,
} from 'lucide-react';
import {
  parseFactsInput, checkGrounding, buildPreview,
  type GroundingCheck,
} from '@/engine/sourcePreview';
import type { QuizItem, PairItem, TimelineItem } from '@/engine/cardToGames';
import { fallbackCards } from '@/engine/contentCards';

interface SourcePreviewProps {
  onBack: () => void;
}

type GameTab = 'quiz' | 'pairs' | 'timeline';

const MAX_SOURCE = 20000;

export default function SourcePreview({ onBack }: SourcePreviewProps) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [source, setSource] = useState(fallbackCards[0].source_text || '');
  const [factsRaw, setFactsRaw] = useState(
    fallbackCards[0].facts.map((f) => `${f.claim} | ${f.citation}`).join('\n')
  );
  const [tab, setTab] = useState<GameTab | null>(null);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [error, setError] = useState<string | null>(null);

  const facts = useMemo(() => parseFactsInput(factsRaw), [factsRaw]);
  const checks = useMemo(() => checkGrounding(facts, source), [facts, source]);
  const preview = useMemo(
    () => (source.trim().length > 0 && facts.length > 0 ? buildPreview(source, title, topic, facts) : null),
    [source, title, topic, facts]
  );
  const groundedCount = checks.filter((c) => c.claimGrounded).length;

  const startQuiz = () => {
    if (!preview || preview.quiz.length === 0) {
      setError('No quiz items could be generated — add more facts.');
      return;
    }
    setQi(0);
    setPicked(null);
    setSecondsLeft(20);
    setError(null);
    setTab('quiz');
  };

  const timedOut = secondsLeft <= 0;

  const handleNext = () => {
    if (!preview) return;
    if (qi + 1 >= preview.quiz.length) setTab(null);
    else {
      setQi(qi + 1);
      setPicked(null);
      setSecondsLeft(20);
    }
  };

  const renderCheck = (c: GroundingCheck) => (
    <div key={c.claim} className="surface-alt rounded-lg px-3 py-2">
      <div className="flex items-start gap-1.5">
        {c.claimGrounded
          ? <Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#4dbf8a' }} />
          : <X size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#e85d5d' }} />}
        <p className="text-[11px] flex-1 min-w-0" style={{ color: 'var(--color-text)' }}>{c.claim}</p>
        <span className="text-[10px] flex-shrink-0 text-muted">{Math.round(c.score * 100)}%</span>
      </div>
      <p className="text-[10px] text-muted mt-1 flex items-start gap-1.5">
        {c.citationFound
          ? <Check size={10} className="mt-0.5 flex-shrink-0" style={{ color: '#4dbf8a' }} />
          : <X size={10} className="mt-0.5 flex-shrink-0" style={{ color: '#e8b04d' }} />}
        <span className="truncate">
          {c.citation ? (c.citationFound ? 'Citation found in source' : 'Citation not found in source') : 'No citation given'}
        </span>
      </p>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={tab ? () => setTab(null) : onBack} className="btn-ghost p-2">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Source to 3 Games</h1>
          <p className="text-xs text-muted">Paste text + facts, check grounding, preview all three games</p>
        </div>
      </div>

      {error && (
        <div className="surface p-3 mb-4" style={{ border: '1px solid var(--color-warning, #e8b04d)' }}>
          <p className="text-xs font-semibold" style={{ color: 'var(--color-warning, #e8b04d)' }}>{error}</p>
        </div>
      )}

      {/* Inputs */}
      <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
        <div className="flex items-center gap-2 mb-2">
          <FileText size={14} className="text-muted" />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Source & Facts</p>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Card title"
            className="surface-alt rounded-xl px-3 py-2 text-sm outline-none min-w-0"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic"
            className="surface-alt rounded-xl px-3 py-2 text-sm outline-none min-w-0"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
        </div>
        <textarea
          value={source}
          onChange={(e) => setSource(e.target.value.slice(0, MAX_SOURCE))}
          rows={4}
          placeholder="Paste validated source text…"
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <textarea
          value={factsRaw}
          onChange={(e) => setFactsRaw(e.target.value)}
          rows={4}
          placeholder={'One fact per line: claim | citation'}
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y mt-2"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <p className="text-[10px] text-muted mt-1">{source.length}/{MAX_SOURCE} chars · {facts.length} facts</p>
      </div>

      {/* Grounding checks */}
      <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
        <div className="flex items-center gap-2 mb-2">
          <ShieldAlert size={14} style={{ color: 'var(--color-primary)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Grounding Checks — {groundedCount}/{checks.length} grounded
          </p>
        </div>
        {checks.length === 0 && <p className="text-xs text-muted">Add facts to see grounding checks.</p>}
        <div className="space-y-2">{checks.map(renderCheck)}</div>
      </div>

      {/* Game previews */}
      {preview && (
        <div className="surface p-4 ornament-border animate-fade-in-up">
          <div className="flex items-center gap-2 mb-3">
            <FlaskConical size={14} style={{ color: 'var(--color-primary)' }} />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Game Previews</p>
          </div>

          {tab === null && (
            <div className="grid gap-2">
              <button onClick={startQuiz} className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left">
                <Zap size={16} style={{ color: '#e8b04d' }} />
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Quiz Race (timed)</span>
                  <span className="block text-[10px] text-muted truncate">{preview.quiz.length} questions · 20s each</span>
                </span>
              </button>
              <button onClick={() => { setError(null); setTab('pairs'); }} className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left">
                <Grid3X3 size={16} style={{ color: '#4dbf8a' }} />
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Match the Pairs</span>
                  <span className="block text-[10px] text-muted truncate">{preview.pairs.length} pairs</span>
                </span>
              </button>
              <button onClick={() => { setError(null); setTab('timeline'); }} className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left">
                <Clock size={16} style={{ color: '#6d7dff' }} />
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Timeline Ordering</span>
                  <span className="block text-[10px] text-muted truncate">
                    {preview.timeline.length > 0 ? `${preview.timeline.length} events` : 'No dated events — falls back to fact order'}
                  </span>
                </span>
              </button>
            </div>
          )}

          {/* Quiz Race preview (timed) */}
          {tab === 'quiz' && preview.quiz[qi] && (
            <div>
              <div className="flex items-center justify-between text-xs mb-3" style={{ color: 'var(--color-text-muted)' }}>
                <span className="flex items-center gap-1">
                  <Timer size={13} style={{ color: secondsLeft <= 5 ? '#e85d5d' : 'var(--color-primary)' }} />
                  {timedOut ? "Time's up" : `${secondsLeft}s`}
                </span>
                <span>{qi + 1}/{preview.quiz.length}</span>
              </div>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text)' }}>
                {preview.quiz[qi].question}
              </h3>
              <div className="space-y-2">
                {preview.quiz[qi].options.map((opt, i) => {
                  const isAnswer = i === preview.quiz[qi].answerIndex;
                  const show = picked !== null || timedOut;
                  return (
                    <button
                      key={i}
                      onClick={() => setPicked(i)}
                      disabled={show}
                      className="w-full text-left p-3 rounded-xl text-sm leading-snug"
                      style={{
                        background: show && isAnswer ? 'rgba(77, 191, 138, 0.15)' : show && picked === i ? 'rgba(232, 93, 93, 0.15)' : 'var(--color-surface-alt)',
                        border: `1.5px solid ${show && isAnswer ? '#4dbf8a' : show && picked === i ? '#e85d5d' : 'var(--color-border)'}`,
                        color: 'var(--color-text)',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {(picked !== null || timedOut) && (
                <p className="text-[11px] text-muted mt-3 italic">Source: {preview.quiz[qi].citation}</p>
              )}
              <button onClick={handleNext} className="btn-primary w-full justify-center text-sm mt-3">
                {qi + 1 >= preview.quiz.length ? 'Done' : 'Next'}
              </button>
            </div>
          )}

          {/* Match the Pairs preview */}
          {tab === 'pairs' && (
            <div className="grid grid-cols-2 gap-2">
              {preview.pairs.map((p: PairItem) => (
                <div key={p.id} className="surface-alt rounded-lg p-2.5">
                  <p className="text-[11px] font-semibold min-w-0" style={{ color: 'var(--color-primary)' }}>{p.left}</p>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--color-text)' }}>{p.right}</p>
                </div>
              ))}
            </div>
          )}

          {/* Timeline preview */}
          {tab === 'timeline' && (
            <div className="space-y-2">
              {[...preview.timeline]
                .sort((a: TimelineItem, b: TimelineItem) => a.year - b.year)
                .map((t) => (
                  <div key={t.id} className="surface-alt rounded-lg px-3 py-2 flex items-center gap-2">
                    <span className="text-xs font-bold flex-shrink-0" style={{ color: 'var(--color-primary)' }}>{t.year}</span>
                    <p className="text-[11px] flex-1 min-w-0" style={{ color: 'var(--color-text)' }}>{t.claim}</p>
                  </div>
                ))}
            </div>
          )}

          {/* Back to previews list */}
          {tab !== null && (
            <button onClick={() => setTab(null)} className="btn-ghost w-full justify-center text-xs mt-3">
              Back to game previews
            </button>
          )}
        </div>
      )}
    </div>
  );
}
