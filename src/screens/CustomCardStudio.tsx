import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft, FileText, FlaskConical, Check, X, Zap, Grid3X3, Clock,
  Timer, Volume2, GraduationCap, TrendingUp, RotateCcw, Sparkles,
} from 'lucide-react';
import { buildCustomCard, type CustomCardResult } from '@/engine/customCardBuilder';
import { saveAttempt } from '@/engine/r3Assessments';
import { useLanguage } from '@/context/LanguageContext';
import { speak, stopSpeaking } from '@/lib/speech';

interface CustomCardStudioProps {
  onBack: () => void;
}

type Mode =
  | { kind: 'menu' }
  | { kind: 'quiz' }
  | { kind: 'pairs' }
  | { kind: 'timeline' }
  | { kind: 'test'; test: 'pre' | 'post' };

const SAMPLE = {
  title: 'Kalinga Coastal Navigation',
  sourceText:
    'The Kalinga coast saw remarkable advances in navigation. A brass meridian dial was established in 1740 to track celestial positions. Shadow tables were used for coastal voyages by 1785, letting sailors plot courses without sight of land. Local artisans restored the dial in 1820 after monsoon damage. The dial also tracked monsoon winds for safe seasonal navigation.',
  facts:
    'Brass meridian dial established in 1740 | Kalinga coastal records, 1740\nShadow tables used for coastal voyages by 1785 | Mariner shadow tables, 1785\nDial restored by local artisans in 1820 | Restoration guild ledger, 1820\nDial tracked monsoon winds for navigation | Monsoon observation notes',
};

const QUIZ_SECONDS = 20;

export default function CustomCardStudio({ onBack }: CustomCardStudioProps) {
  const { language } = useLanguage();
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [facts, setFacts] = useState('');
  const [result, setResult] = useState<CustomCardResult | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'menu' });

  // Quiz runner state
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(QUIZ_SECONDS);

  // Test runner state
  const [tq, setTq] = useState(0);
  const [tpicked, setTpicked] = useState<number | null>(null);
  const [testScore, setTestScore] = useState(0);
  const [preScore, setPreScore] = useState<number | null>(null);
  const [postScore, setPostScore] = useState<number | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const handleSample = () => {
    setTitle(SAMPLE.title);
    setSource(SAMPLE.sourceText);
    setFacts(SAMPLE.facts);
    setResult(null);
  };

  const handleGenerate = () => {
    const built = buildCustomCard({ title, sourceText: source, facts, language });
    setResult(built);
    setMode({ kind: 'menu' });
  };

  const readAloud = (text: string) => speak(text, language);

  // Quiz countdown
  useEffect(() => {
    if (mode.kind !== 'quiz' || picked !== null) return;
    if (secondsLeft <= 0) {
      setPicked(-1);
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, picked, mode.kind]);

  const q = result && mode.kind === 'quiz' ? result.quizRace[qi] : null;
  const testQ =
    result && mode.kind === 'test'
      ? mode.test === 'pre'
        ? result.preTest[tq]
        : result.postTest[tq]
      : null;
  const testLen = result && mode.kind === 'test' ? (mode.test === 'pre' ? result.preTest.length : result.postTest.length) : 0;

  const totalFacts = result?.grounding.totalFacts ?? 0;
  const acceptedFacts = result?.grounding.acceptedFacts ?? 0;
  const rejectedFacts = result?.grounding.rejectedFacts ?? 0;

  const pairsGrid = useMemo(() => result?.matchPairs ?? [], [result]);
  const timelineSorted = useMemo(() => result?.timelineItems ?? [], [result]);

  const handleTestNext = () => {
    if (mode.kind !== 'test' || !testQ) return;
    const lastCorrect = tpicked === testQ.answerIndex;
    if (tq + 1 >= testLen) {
      const computed = testScore + (lastCorrect ? 1 : 0);
      if (mode.test === 'pre') {
        setPreScore(computed);
        void saveAttempt({ learnerName: 'Studio User', cardId: 'custom-card', kind: 'pre', score: computed, isDemo: false });
      } else {
        setPostScore(computed);
        void saveAttempt({ learnerName: 'Studio User', cardId: 'custom-card', kind: 'post', score: computed, isDemo: false });
      }
      setMode({ kind: 'menu' });
      setTq(0);
      setTpicked(null);
      setTestScore(0);
    } else {
      if (lastCorrect) setTestScore((s) => s + 1);
      setTq(tq + 1);
      setTpicked(null);
    }
  };

  const startQuiz = () => {
    if (!result || result.quizRace.length === 0) return;
    setQi(0); setPicked(null); setSecondsLeft(QUIZ_SECONDS);
    setMode({ kind: 'quiz' });
  };

  const startTest = (test: 'pre' | 'post') => {
    if (!result) return;
    const len = test === 'pre' ? result.preTest.length : result.postTest.length;
    if (len === 0) return;
    setTq(0); setTpicked(null); setTestScore(0);
    setMode({ kind: 'test', test });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => (mode.kind === 'menu' ? onBack() : setMode({ kind: 'menu' }))} className="btn-ghost p-2 flex-shrink-0">
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl font-bold truncate" style={{ color: 'var(--color-text)' }}>Custom Card Studio</h1>
          <p className="text-xs text-muted truncate">Paste source + facts — play all 3 games & take pre/post tests</p>
        </div>
      </div>

      {/* Form */}
      <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
        <div className="flex items-center gap-2 mb-2">
          <FileText size={14} className="text-muted" />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Source & Facts</p>
          <button onClick={handleSample} className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold flex-shrink-0"
            style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-primary)' }}>
            <Sparkles size={11} /> 1-Click Sample Heritage Card
          </button>
        </div>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Card title"
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none mb-2"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <textarea
          value={source}
          onChange={(e) => setSource(e.target.value)}
          rows={4}
          placeholder="Paste validated source text…"
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <textarea
          value={facts}
          onChange={(e) => setFacts(e.target.value)}
          rows={4}
          placeholder={'Optional facts, one per line: claim | citation'}
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y mt-2"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <button
          onClick={handleGenerate}
          disabled={!source.trim()}
          className="btn-primary w-full justify-center text-sm mt-3 disabled:opacity-50"
        >
          <FlaskConical size={15} /> Generate Card & Grounding Check
        </button>
      </div>

      {/* Grounding badges */}
      {result && (
        <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Grounding Check</p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
              style={{ background: 'rgba(77, 191, 138, 0.12)', border: '1px solid #4dbf8a', color: '#4dbf8a' }}>
              <Check size={11} /> {acceptedFacts} passed
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
              style={{ background: 'rgba(232, 93, 93, 0.12)', border: '1px solid #e85d5d', color: '#e85d5d' }}>
              <X size={11} /> {rejectedFacts} rejected
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
              style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
              {totalFacts} facts · {Math.round(result.grounding.groundingRate * 100)}% grounded
            </span>
          </div>
          <p className="text-[10px] text-muted mt-2">{result.grounding.citationsFound} citation(s) found verbatim in source</p>
        </div>
      )}

      {/* Launchers / runners */}
      {result && mode.kind === 'menu' && (
        <div className="grid gap-2 animate-fade-in-up">
          <button onClick={startQuiz} className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left">
            <Zap size={16} style={{ color: '#e8b04d' }} className="flex-shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Quiz Race (timed)</span>
              <span className="block text-[10px] text-muted truncate">{result.quizRace.length} questions · {QUIZ_SECONDS}s each</span>
            </span>
          </button>
          <button
            onClick={() => setMode({ kind: 'pairs' })}
            disabled={pairsGrid.length === 0}
            className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left disabled:opacity-50"
          >
            <Grid3X3 size={16} style={{ color: '#4dbf8a' }} className="flex-shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Match the Pairs</span>
              <span className="block text-[10px] text-muted truncate">{pairsGrid.length} pairs</span>
            </span>
          </button>
          <button
            onClick={() => setMode({ kind: 'timeline' })}
            disabled={timelineSorted.length === 0}
            className="surface-alt w-full p-3 rounded-xl flex items-center gap-3 text-left disabled:opacity-50"
          >
            <Clock size={16} style={{ color: '#6d7dff' }} className="flex-shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-bold" style={{ color: 'var(--color-text)' }}>Timeline Ordering</span>
              <span className="block text-[10px] text-muted truncate">{timelineSorted.length} events (year order)</span>
            </span>
          </button>

          {/* Pre/post tests */}
          <div className="surface p-3">
            <div className="flex items-center gap-2 mb-2">
              <GraduationCap size={14} style={{ color: 'var(--color-primary)' }} />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pre/Post Tests (10 questions)</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => startTest('pre')} disabled={result.preTest.length === 0}
                className="flex-1 min-w-0 px-2 py-2 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}>
                Start Pre-Test{preScore !== null ? ` (${preScore}/10)` : ''}
              </button>
              <button onClick={() => startTest('post')} disabled={result.postTest.length === 0}
                className="flex-1 min-w-0 px-2 py-2 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}>
                Start Post-Test{postScore !== null ? ` (${postScore}/10)` : ''}
              </button>
            </div>
            {preScore !== null && postScore !== null && (
              <div className="flex items-center gap-2 mt-2 surface-alt rounded-lg px-3 py-2">
                <TrendingUp size={13} style={{ color: postScore - preScore >= 0 ? '#4dbf8a' : '#e85d5d' }} />
                <p className="text-[11px] font-semibold" style={{ color: postScore - preScore >= 0 ? '#4dbf8a' : '#e85d5d' }}>
                  Learning gain: {postScore - preScore >= 0 ? '+' : ''}{postScore - preScore} ({preScore}/10 → {postScore}/10)
                </p>
              </div>
            )}
            {(preScore !== null || postScore !== null) && (
              <p className="text-[10px] text-muted mt-1">Raw scores saved for "Studio User" (visible in R3 admin gains).</p>
            )}
          </div>
        </div>
      )}

      {/* Quiz Race runner */}
      {mode.kind === 'quiz' && q && (
        <div className="space-y-3">
          <div className="flex items-center justify-between surface p-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <span className="flex items-center gap-1">
              <Timer size={13} style={{ color: secondsLeft <= 5 ? '#e85d5d' : 'var(--color-primary)' }} />
              {secondsLeft}s
            </span>
            <span>{qi + 1}/{result?.quizRace.length}</span>
          </div>
          <div className="surface p-4 ornament-border">
            <h3 className="text-sm font-semibold leading-relaxed" style={{ color: 'var(--color-text)' }}>{q.question}</h3>
          </div>
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const isAnswer = i === q.answerIndex;
              const show = picked !== null;
              return (
                <button
                  key={i}
                  onClick={() => setPicked(i)}
                  disabled={show}
                  className="w-full text-left p-3 rounded-xl text-sm leading-snug"
                  style={{
                    background: show && isAnswer ? 'rgba(77, 191, 138, 0.15)' : show && picked === i ? 'rgba(232, 93, 93, 0.15)' : 'var(--color-surface)',
                    border: `1.5px solid ${show && isAnswer ? '#4dbf8a' : show && picked === i ? '#e85d5d' : 'var(--color-border)'}`,
                    color: 'var(--color-text)',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {(picked !== null || secondsLeft <= 0) && (
            <div className="surface p-3 flex items-center justify-between gap-2">
              <p className="text-[11px] text-muted min-w-0 truncate">Source: {q.citation}</p>
              <button onClick={() => readAloud(q.question + '. ' + q.citation)} className="btn-ghost p-1.5 flex-shrink-0">
                <Volume2 size={14} />
              </button>
            </div>
          )}
          <button
            onClick={() => {
              if (qi + 1 >= (result?.quizRace.length ?? 0)) setMode({ kind: 'menu' });
              else { setQi(qi + 1); setPicked(null); setSecondsLeft(QUIZ_SECONDS); }
            }}
            className="btn-primary w-full justify-center text-sm"
          >
            {qi + 1 >= (result?.quizRace.length ?? 0) ? 'Finish' : 'Next'}
          </button>
        </div>
      )}

      {/* Match the Pairs preview (interactive matching) */}
      {mode.kind === 'pairs' && (
        <PairsRunner pairs={pairsGrid} onDone={() => setMode({ kind: 'menu' })} />
      )}

      {/* Timeline viewer */}
      {mode.kind === 'timeline' && (
        <div className="space-y-2">
          {timelineSorted.map((it) => (
            <div key={it.id} className="surface p-3 flex items-center gap-2">
              <span className="text-sm font-bold flex-shrink-0 w-12 text-center" style={{ color: 'var(--color-primary)' }}>{it.year}</span>
              <p className="text-xs flex-1 min-w-0" style={{ color: 'var(--color-text)' }}>{it.claim}</p>
            </div>
          ))}
          <button onClick={() => setMode({ kind: 'menu' })} className="btn-ghost w-full justify-center text-xs">
            Back
          </button>
        </div>
      )}

      {/* Pre/Post test runner */}
      {mode.kind === 'test' && testQ && (
        <div className="space-y-3">
          <div className="flex items-center justify-between surface p-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            <span className="flex items-center gap-1">
              <GraduationCap size={13} style={{ color: 'var(--color-primary)' }} />
              {mode.test === 'pre' ? 'Pre-Test' : 'Post-Test'}
            </span>
            <span>{tq + 1}/{testLen}</span>
          </div>
          <div className="surface p-4 ornament-border">
            <h3 className="text-sm font-semibold leading-relaxed" style={{ color: 'var(--color-text)' }}>{testQ.question}</h3>
          </div>
          <div className="space-y-2">
            {testQ.options.map((opt, i) => {
              const isAnswer = i === testQ.answerIndex;
              const show = tpicked !== null;
              return (
                <button
                  key={i}
                  onClick={() => setTpicked(i)}
                  disabled={show}
                  className="w-full text-left p-3 rounded-xl text-sm leading-snug"
                  style={{
                    background: show && isAnswer ? 'rgba(77, 191, 138, 0.15)' : show && tpicked === i ? 'rgba(232, 93, 93, 0.15)' : 'var(--color-surface)',
                    border: `1.5px solid ${show && isAnswer ? '#4dbf8a' : show && tpicked === i ? '#e85d5d' : 'var(--color-border)'}`,
                    color: 'var(--color-text)',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {tpicked !== null && (
            <div className="surface p-3">
              <p className="text-xs font-semibold mb-1" style={{ color: tpicked === testQ.answerIndex ? '#4dbf8a' : '#e85d5d' }}>
                {tpicked === testQ.answerIndex ? 'Correct' : 'Not quite'}
              </p>
              <p className="text-[11px] text-muted">{testQ.explanation}</p>
              <p className="text-[10px] text-muted mt-1 italic">Source: {testQ.citation}</p>
              <button onClick={handleTestNext} className="btn-primary w-full justify-center text-sm mt-3">
                {tq + 1 >= testLen ? 'Submit' : 'Next'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Reset */}
      {result && mode.kind === 'menu' && (
        <button
          onClick={() => { setResult(null); setPreScore(null); setPostScore(null); }}
          className="btn-ghost w-full justify-center text-xs mt-4"
        >
          <RotateCcw size={13} /> Start over with a new card
        </button>
      )}

      {/* i18n footer label (respects current language) */}
      <p className="text-[10px] text-muted mt-4 text-center">Custom Card Studio · offline generation, no paid APIs</p>
    </div>
  );
}

// ---------- Interactive pairs matching ----------

function PairsRunner({ pairs, onDone }: {
  pairs: CustomCardResult['matchPairs'];
  onDone: () => void;
}) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());

  const rightColumn = useMemo(() => {
    const copy = [...pairs];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [pairs]);

  useEffect(() => {
    if (matched.size > 0 && matched.size === pairs.length) {
      const timer = setTimeout(onDone, 900);
      return () => clearTimeout(timer);
    }
  }, [matched, pairs.length, onDone]);

  const tryMatch = (l: string | null, r: string | null) => {
    if (!l || !r) return;
    if (l === r) {
      setMatched((prev) => new Set(prev).add(l));
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      setTimeout(() => { setSelectedLeft(null); setSelectedRight(null); }, 500);
    }
  };

  const tile = (pairKey: string, text: string, side: 'left' | 'right') => {
    const isMatched = matched.has(pairKey);
    const isSelected = side === 'left' ? selectedLeft === pairKey : selectedRight === pairKey;
    return (
      <button
        key={`${pairKey}-${side}`}
        onClick={() => {
          if (isMatched) return;
          if (side === 'left') { setSelectedLeft(pairKey); tryMatch(pairKey, selectedRight); }
          else { setSelectedRight(pairKey); tryMatch(selectedLeft, pairKey); }
        }}
        disabled={isMatched}
        className="w-full p-2.5 rounded-xl text-[11px] leading-snug text-left transition-all"
        style={{
          background: isMatched ? 'rgba(77, 191, 138, 0.12)' : isSelected ? 'var(--color-primary)' : 'var(--color-surface-alt)',
          border: `1.5px solid ${isMatched ? '#4dbf8a' : isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
          color: isMatched ? '#4dbf8a' : isSelected ? 'var(--color-bg)' : 'var(--color-text)',
        }}
      >
        <span className="block">{text}</span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted text-center">Tap one item from each column to match it.</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2 min-w-0">{pairs.map((p) => tile(p.pairKey, p.left, 'left'))}</div>
        <div className="space-y-2 min-w-0">{rightColumn.map((p) => tile(p.pairKey, p.right, 'right'))}</div>
      </div>
      <p className="text-[11px] text-muted text-center">{matched.size}/{pairs.length} matched</p>
    </div>
  );
}
