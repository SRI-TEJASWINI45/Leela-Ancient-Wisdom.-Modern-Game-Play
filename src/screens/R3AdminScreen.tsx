import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  buildAssessment, buildAssessmentPair, loadAttempts, saveAttempt, seedDemoCohort, isDemoCohortSeeded,
  isGeminiConfigured, computeGains, computeCohortStats, buildScoresCsv, buildScoresJson, computeWeakTopics,
  computeLearnerBreakdown, DEMO_LEARNERS, type AssessmentAttempt, type AssessmentQuestion, type LearningGain, type TopicScore,
} from '@/engine/r3Assessments';
import {
  loadTeacherCards, submitTeacherCard, setTeacherCardStatus, teacherCardToContentCard,
  loadAuditLog, type TeacherCard, type TeacherCardStatus, type AuditEntry,
} from '@/engine/r3ContentAdmin';
import { demoLogin, getLocalSession, isTeacher, requireRole, type Role } from '@/security/rbac';
import { recordAudit, AUDIT_ACTIONS } from '@/security/auditLog';
import {
  guardedSubmitTeacherCard, guardedSetTeacherCardStatus, guardedLoadAuditLog,
} from '@/security/actionGuards';
import type { ContentCard } from '@/engine/contentCards';
import {
  ArrowLeft, GraduationCap, TrendingUp, ClipboardCheck, ShieldCheck, Download, Plus,
  Check, X, Loader2, Users, FlaskConical, Clock3, Sparkles, Lightbulb, BookOpen, Target, ChevronRight,
  ScrollText, Lock, UserCog,
} from 'lucide-react';

interface R3AdminScreenProps {
  onBack: () => void;
}

type Tab = 'gain' | 'topics' | 'queue' | 'audit';

type RunnerSpec =
  | { mode: 'card'; card: ContentCard; kind: 'pre' | 'post' }
  | { mode: 'custom'; questions: AssessmentQuestion[]; kind: 'pre' | 'post'; topic: string };

const STATUS_STYLE: Record<TeacherCardStatus, { label: string; color: string }> = {
  pending_approval: { label: 'Pending Approval', color: 'var(--color-warning, #e8b04d)' },
  approved: { label: 'Approved', color: 'var(--color-success, #4dbf8a)' },
  rejected: { label: 'Rejected', color: 'var(--color-error, #e85d5d)' },
};

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------- Pre/Post test runner ----------

function TestRunner({
  spec, onDone,
}: {
  spec: RunnerSpec;
  onDone: (score: number) => void;
}) {
  const questions = useMemo<AssessmentQuestion[]>(() => {
    if (spec.mode === 'custom') return spec.questions;
    return buildAssessment(spec.card, spec.kind === 'pre' ? 0 : 1);
  }, [spec]);
  const title = spec.mode === 'card' ? spec.card.title : spec.topic;
  const kind = spec.mode === 'card' ? spec.kind : spec.kind;
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);

  const q = questions[qi];

  const handlePick = (idx: number) => {
    if (picked !== null || !q) return;
    setPicked(idx);
    if (idx === q.answerIndex) setCorrect((c) => c + 1);
  };

  const handleNext = () => {
    if (qi + 1 >= questions.length) {
      onDone(correct);
    } else {
      setQi(qi + 1);
      setPicked(null);
    }
  };

  if (!q) return null;

  return (
    <div className="surface p-4 ornament-border animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {kind === 'pre' ? 'Pre-Test' : 'Post-Test'} — {title}
        </p>
        <p className="text-xs text-muted">{qi + 1}/{questions.length}</p>
      </div>
      <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text)' }}>{q.question}</h3>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answerIndex;
          const show = picked !== null;
          return (
            <button
              key={i}
              onClick={() => handlePick(i)}
              disabled={show}
              className="w-full text-left p-3 rounded-xl transition-all text-sm leading-snug"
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
      {picked !== null && (
        <>
          <div className="surface-alt rounded-xl p-3 mt-3">
            <p className="text-xs font-semibold mb-1" style={{ color: picked === q.answerIndex ? '#4dbf8a' : '#e85d5d' }}>
              {picked === q.answerIndex ? 'Correct' : 'Not quite'}
            </p>
            <p className="text-[11px] text-muted leading-relaxed">{q.explanation}</p>
            <p className="text-[10px] text-muted mt-1.5 italic">Source: {q.citation}</p>
          </div>
          <button onClick={handleNext} className="btn-primary w-full justify-center text-sm mt-3">
            {qi + 1 >= questions.length ? 'Submit' : 'Next'}
          </button>
        </>
      )}
    </div>
  );
}

// ---------- Tab (a): Pre/Post & Gain ----------

function GainTab({ cards, attempts, gains, cohort, onSeed, seeding, onAttemptSaved, role, actor }: {
  cards: ContentCard[];
  attempts: AssessmentAttempt[];
  gains: LearningGain[];
  cohort: ReturnType<typeof computeCohortStats>;
  onSeed: () => void;
  seeding: boolean;
  onAttemptSaved: () => void;
  role: Role;
  actor: string;
}) {
  const { profile } = useAuth();
  const [runner, setRunner] = useState<RunnerSpec | null>(null);
  const [expandedLearners, setExpandedLearners] = useState<Set<string>>(new Set());

  const toggleLearner = (key: string) => {
    setExpandedLearners((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const cardTitles = useMemo(() => new Map(cards.map((c) => [c.id, c.title] as const)), [cards]);
  const demoNames = useMemo(() => new Set<string>(DEMO_LEARNERS), []);
  const [customText, setCustomText] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [customBusy, setCustomBusy] = useState(false);
  const [customPair, setCustomPair] = useState<{ pre: AssessmentQuestion[]; post: AssessmentQuestion[]; topic: string } | null>(null);
  const [insights, setInsights] = useState<{ score: number; kind: 'pre' | 'post'; total: number } | null>(null);

  const handleDone = async (score: number) => {
    if (!runner) return;
    const cardId = runner.mode === 'card' ? runner.card.id : `custom-${runner.topic.toLowerCase().replace(/\s+/g, '-').slice(0, 24) || 'content'}`;
    const kind = runner.kind;
    await saveAttempt({
      learnerName: profile?.display_name || 'Current User',
      cardId,
      kind,
      score,
      isDemo: false,
    });
    setRunner(null);
    setInsights({ score, kind, total: 10 });
    onAttemptSaved();
  };

  const handleGenerateCustom = async () => {
    if (!customText.trim() || customBusy) return;
    setCustomBusy(true);
    const pair = await buildAssessmentPair(customText, customTopic);
    setCustomBusy(false);
    if (pair.pre.length > 0) {
      setCustomPair({ ...pair, topic: customTopic.trim() || 'Custom Content' });
    }
  };

  if (runner) {
    return <TestRunner spec={runner} onDone={handleDone} />;
  }

  return (
    <div className="space-y-4">
      {/* Post-test learnings & insights (shown after submitting a test) */}
      {insights && (
        <div className="surface p-4 ornament-border animate-fade-in-up">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb size={15} style={{ color: 'var(--color-primary)' }} />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {insights.kind === 'post' ? 'Post-Test Learnings & Insights' : 'Pre-Test Baseline Check'}
            </p>
          </div>
          <p className="text-sm font-bold mb-2" style={{ color: 'var(--color-text)' }}>
            You scored {insights.score}/{insights.total}
          </p>
          {insights.kind === 'post' ? (
            <div className="space-y-1.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <p className="flex items-start gap-1.5"><Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#4dbf8a' }} /> Concepts mastered: {insights.score} of {insights.total} post-test items answered correctly.</p>
              <p className="flex items-start gap-1.5"><TrendingUp size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--color-primary)' }} /> What changed since baseline: your gain is recorded in the cohort panel below.</p>
              <p className="flex items-start gap-1.5"><Target size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#e8b04d' }} /> Remaining gaps: the {insights.total - insights.score} missed items — re-run the test after review to close them.</p>
            </div>
          ) : (
            <p className="text-xs text-muted">Baseline recorded — take the Post-Test after studying to measure your learning gain.</p>
          )}
          <button onClick={() => setInsights(null)} className="btn-ghost text-xs mt-2">Dismiss</button>
        </div>
      )}

      {/* Cohort stats */}
      <div className="surface p-4 ornament-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: 'var(--color-primary)' }} />
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Cohort Average</p>
          </div>
          <button
            onClick={onSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium disabled:opacity-50"
            style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
          >
            {seeding ? <Loader2 size={11} className="animate-spin" /> : <FlaskConical size={11} />}
            Seed 12 Demo Learners
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-[10px] text-muted uppercase tracking-wide">Pre</p>
            <p className="text-base font-bold" style={{ color: 'var(--color-text)' }}>{cohort.avgPre}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted uppercase tracking-wide">Post</p>
            <p className="text-base font-bold" style={{ color: 'var(--color-text)' }}>{cohort.avgPost}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted uppercase tracking-wide">Gain</p>
            <p className="text-base font-bold glow-text-gold" style={{ color: 'var(--color-primary)' }}>+{cohort.avgGain}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted uppercase tracking-wide">Gain %</p>
            <p className="text-base font-bold" style={{ color: 'var(--color-success, #4dbf8a)' }}>{cohort.avgGainPercent}%</p>
          </div>
        </div>
        <p className="text-[10px] text-muted mt-2">
          {cohort.count} learners · Demo/Synthetic data — no PII
        </p>
      </div>

      {/* Take a real test — Pre-Test (baseline) section */}
      <div className="surface p-4">
        <div className="flex items-center gap-2 mb-1">
          <BookOpen size={14} style={{ color: 'var(--color-primary)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pre-Test — Baseline Check</p>
        </div>
        <p className="text-[11px] text-muted mb-2">Taken before studying. Establishes what the learner already knows.</p>
        <div className="space-y-2">
          {cards.slice(0, 3).map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              <p className="text-xs flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{c.title}</p>
              <button
                onClick={() => setRunner({ mode: 'card', card: c, kind: 'pre' })}
                className="px-2.5 py-1 rounded-lg text-[10px] font-medium flex-shrink-0"
                style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
              >
                Start Pre-Test
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Post-Test section */}
      <div className="surface p-4">
        <div className="flex items-center gap-2 mb-1">
          <Target size={14} style={{ color: '#4dbf8a' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Post-Test — Measure the Gain</p>
        </div>
        <p className="text-[11px] text-muted mb-2">Taken after studying. Compared against the baseline to compute learning gain and insights.</p>
        <div className="space-y-2">
          {cards.slice(0, 3).map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              <p className="text-xs flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{c.title}</p>
              <button
                onClick={() => setRunner({ mode: 'card', card: c, kind: 'post' })}
                className="px-2.5 py-1 rounded-lg text-[10px] font-medium flex-shrink-0"
                style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}
              >
                Start Post-Test
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Pre/Post from Custom Content */}
      <div className="surface p-4 ornament-border">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles size={14} style={{ color: 'var(--color-primary)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Generate Pre/Post from Custom Content</p>
          <span
            className="ml-auto px-2 py-0.5 rounded-full text-[9px] font-bold uppercase"
            style={{
              background: 'var(--color-surface-alt)',
              border: '1px solid var(--color-border)',
              color: isGeminiConfigured() ? 'var(--color-success, #4dbf8a)' : 'var(--color-text-muted)',
            }}
          >
            {isGeminiConfigured() ? 'Gemini live' : 'Offline mode'}
          </span>
        </div>
        <p className="text-[11px] text-muted mb-2">
          Paste any text or topic — get a 10-question pre-test and a 10-question post-test on it.
        </p>
        <input
          value={customTopic}
          onChange={(e) => setCustomTopic(e.target.value)}
          placeholder="Topic (optional, e.g. Monsoon Navigation)"
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none mb-2"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <textarea
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          rows={4}
          placeholder="Paste source text here…"
          className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y"
          style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
        />
        <button
          onClick={handleGenerateCustom}
          disabled={!customText.trim() || customBusy}
          className="btn-primary w-full justify-center text-sm mt-2 disabled:opacity-50"
        >
          {customBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          Generate 10 Pre + 10 Post Questions
        </button>
        {customPair && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2">
              <p className="text-xs flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>
                "{customPair.topic}" — {customPair.pre.length} pre + {customPair.post.length} post ready
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setRunner({ mode: 'custom', questions: customPair.pre, kind: 'pre', topic: customPair.topic })}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
                style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
              >
                Take Pre-Test
              </button>
              <button
                onClick={() => setRunner({ mode: 'custom', questions: customPair.post, kind: 'post', topic: customPair.topic })}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
                style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}
              >
                Take Post-Test
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Per-learner gains */}
      <div className="surface p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Raw Scores & Gains</p>
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                downloadFile(buildScoresCsv(gains), 'learning-gain-raw-scores.csv', 'text/csv;charset=utf-8');
                void recordAudit({ user: actor, role, action: AUDIT_ACTIONS.scoreExport, target: 'CSV', detail: `${gains.length} learners` });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium"
              style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
            >
              <Download size={11} /> CSV
            </button>
            <button
              onClick={() => {
                downloadFile(buildScoresJson(gains), 'learning-gain-raw-scores.json', 'application/json');
                void recordAudit({ user: actor, role, action: AUDIT_ACTIONS.scoreExport, target: 'JSON', detail: `${gains.length} learners` });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium"
              style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
            >
              <Download size={11} /> JSON
            </button>
          </div>
        </div>
        <div className="space-y-1.5">
          {gains.length === 0 && <p className="text-xs text-muted">No attempts yet — seed the demo cohort or take a test.</p>}
          {gains.map((g) => {
            const expanded = expandedLearners.has(`${g.learnerName}|${g.cardId}`);
            const breakdown = computeLearnerBreakdown(attempts, g.learnerName, cardTitles);
            const isDemo = demoNames.has(g.learnerName);
            return (
              <div key={`${g.learnerName}|${g.cardId}`} className="surface-alt rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleLearner(`${g.learnerName}|${g.cardId}`)}
                  className="w-full flex items-center gap-2 text-xs px-3 py-2.5 text-left"
                >
                  <span className="flex-shrink-0 transition-transform" style={{ transform: expanded ? 'rotate(90deg)' : 'none' }}>
                    <ChevronRight size={13} className="text-muted" />
                  </span>
                  <p className="flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>
                    {g.learnerName}
                    {isDemo && (
                      <span className="ml-1.5 px-1 py-0.5 rounded text-[8px] font-bold uppercase align-middle"
                        style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>
                        Demo
                      </span>
                    )}
                  </p>
                  <p className="flex-shrink-0 text-muted">{g.preScore ?? '—'} → {g.postScore ?? '—'}</p>
                  <p className="flex-shrink-0 w-10 text-right font-semibold"
                    style={{ color: g.gain > 0 ? 'var(--color-success, #4dbf8a)' : g.gain < 0 ? 'var(--color-error, #e85d5d)' : 'var(--color-text-muted)' }}>
                    {g.gain > 0 ? '+' : ''}{g.gain}
                  </p>
                  <p className="flex-shrink-0 w-12 text-right text-muted">{g.gainPercent}%</p>
                </button>
                {expanded && (
                  <div className="px-3 pb-3 pt-1 space-y-2 animate-fade-in-up" style={{ borderTop: '1px solid var(--color-border)' }}>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] pt-2">
                      <span className="text-muted">Pre: <strong style={{ color: 'var(--color-text)' }}>{g.preScore ?? '—'}/10</strong></span>
                      <span className="text-muted">Post: <strong style={{ color: 'var(--color-text)' }}>{g.postScore ?? '—'}/10</strong></span>
                      <span className="text-muted">Gain: <strong style={{ color: g.gain > 0 ? '#4dbf8a' : g.gain < 0 ? '#e85d5d' : 'var(--color-text)' }}>{g.gain > 0 ? '+' : ''}{g.gain}</strong></span>
                      <span className="text-muted">Gain %: <strong style={{ color: 'var(--color-text)' }}>{g.gainPercent}%</strong></span>
                    </div>
                    <div className="text-[11px] space-y-1">
                      <p className="flex items-start gap-1.5">
                        <Check size={11} className="mt-0.5 flex-shrink-0" style={{ color: '#4dbf8a' }} />
                        <span className="text-muted">
                          <strong style={{ color: 'var(--color-text)' }}>Mastered:</strong>{' '}
                          {breakdown.strengths.length > 0 ? breakdown.strengths.join(', ') : 'No topic at 8+/10 yet'}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <X size={11} className="mt-0.5 flex-shrink-0" style={{ color: '#e85d5d' }} />
                        <span className="text-muted">
                          <strong style={{ color: 'var(--color-text)' }}>Missed:</strong>{' '}
                          {breakdown.missed.length > 0 ? breakdown.missed.join(', ') : 'Nothing below 6/10'}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <Target size={11} className="mt-0.5 flex-shrink-0" style={{ color: '#e8b04d' }} />
                        <span className="text-muted"><strong style={{ color: 'var(--color-text)' }}>Next step:</strong> {breakdown.nextStep}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Tab (b): Weak Topics ----------

function TopicsTab({ topics, maxScore }: { topics: TopicScore[]; maxScore: number }) {
  return (
    <div className="surface p-4 ornament-border">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
        Weak Topics — lowest average score first
      </p>
      <div className="space-y-3">
        {topics.length === 0 && <p className="text-xs text-muted">No scores recorded yet.</p>}
        {topics.map((t) => (
          <div key={t.cardId}>
            <div className="flex items-center justify-between flex-wrap gap-x-2 mb-1">
              <p className="text-xs font-medium min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{t.cardTitle}</p>
              <p className="text-xs flex-shrink-0 text-muted">
                avg {t.avgScore}/10 · {t.attempts} attempts
              </p>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
              <div
                className="h-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, (t.avgScore / maxScore) * 100)}%`,
                  background: t.avgScore < 5 ? 'var(--color-error, #e85d5d)' : t.avgScore < 7 ? 'var(--color-warning, #e8b04d)' : 'var(--color-success, #4dbf8a)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Tab (c): Content Approval Queue ----------

function QueueTab({ cards, role, actor, onSelectRole, onRefresh }: {
  cards: TeacherCard[];
  role: Role;
  actor: string;
  onSelectRole: (role: Role) => void;
  onRefresh: () => void;
}) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [source, setSource] = useState('');
  const [claims, setClaims] = useState('');
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const canApprove = isTeacher(role);

  const handleSubmit = async () => {
    if (busy) return;
    setSubmitError(null);
    const guard = guardedSubmitTeacherCard({ title, topic, sourceText: source, facts: claims.split('\n').map((line) => {
      const [claim, citation] = line.split('|').map((s) => s.trim());
      return { claim: claim || '', citation: citation || title };
    }) });
    if (!guard.allowed) {
      setSubmitError(
        guard.status === 429
          ? '429 — Too Many Requests: wait a minute before submitting again.'
          : '400 — Invalid input: title is required (max 200 chars); each fact needs a claim (max 500 chars, 100 facts max).'
      );
      return;
    }
    setBusy(true);
    const facts = claims
      .split('\n')
      .map((line) => {
        const [claim, citation] = line.split('|').map((s) => s.trim());
        return { claim: claim || '', citation: citation || title };
      })
      .filter((f) => f.claim);
    await submitTeacherCard({ title, topic, sourceText: source, facts, submittedBy: 'Teacher (HWA26-5K4U)' });
    await recordAudit({
      user: actor,
      role,
      action: AUDIT_ACTIONS.cardUpload,
      target: title.trim(),
      detail: `${facts.length} facts`,
    });
    setTitle(''); setTopic(''); setSource(''); setClaims('');
    setBusy(false);
    onRefresh();
  };

  const act = async (id: string, status: TeacherCardStatus) => {
    const pre = guardedSetTeacherCardStatus(id, status, role);
    if (!pre.allowed) {
      setDenied(
        pre.status === 429
          ? '429 — Too Many Requests: too many reviews in a minute.'
          : pre.status === 403
            ? '403 — Forbidden: only teacher or content_admin can approve or reject content.'
            : '400 — Invalid input.'
      );
      return;
    }
    const res = await setTeacherCardStatus(id, status, role, actor);
    if (!res.allowed) {
      setDenied(`${res.status ?? 403} — ${res.error ?? 'Forbidden'}`);
      return;
    }
    setDenied(null);
    onRefresh();
  };

  return (
    <div className="space-y-4">
      {/* R4 demo role login */}
      <div className="surface p-4 ornament-border">
        <div className="flex items-center gap-2 mb-1">
          <UserCog size={15} style={{ color: 'var(--color-primary)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Demo Role Login</p>
        </div>
        <p className="text-[11px] text-muted mb-2">
          Signed in as <strong style={{ color: 'var(--color-text)' }}>{actor}</strong> · role <strong style={{ color: 'var(--color-primary)' }}>{role}</strong>. Approve/Reject needs teacher or content_admin.
        </p>
        <div className="flex gap-1.5 flex-wrap">
          {(['learner', 'teacher', 'content_admin'] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => onSelectRole(r)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex-shrink-0"
              style={
                role === r
                  ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                  : { background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }
              }
            >
              {r === 'learner' ? 'Learner' : r === 'teacher' ? 'Teacher' : 'Content Admin'}
            </button>
          ))}
        </div>
      </div>

      {/* Upload form */}
      <div className="surface p-4 ornament-border">
        <div className="flex items-center gap-2 mb-3">
          <Plus size={15} style={{ color: 'var(--color-primary)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Upload New Content Card</p>
        </div>
        <div className="space-y-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Card title"
            className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. Ancient Science)"
            className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
          <textarea
            value={source}
            onChange={(e) => setSource(e.target.value)}
            rows={3}
            placeholder="Source text (validated, cited)"
            className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
          <textarea
            value={claims}
            onChange={(e) => setClaims(e.target.value)}
            rows={3}
            placeholder={'One fact per line: claim | citation'}
            className="w-full surface-alt rounded-xl px-3 py-2 text-sm outline-none resize-y"
            style={{ color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          />
          <button
            onClick={handleSubmit}
            disabled={busy}
            className="btn-primary w-full justify-center text-sm disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Submit for Approval
          </button>
        </div>
      </div>

      {/* Queue */}
      <div className="surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Approval Queue</p>
        <div className="space-y-3">
          {cards.length === 0 && <p className="text-xs text-muted">No teacher submissions yet.</p>}
          {cards.map((c) => {
            const st = STATUS_STYLE[c.status];
            return (
              <div key={c.id} className="surface-alt rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-bold min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{c.title}</p>
                  <span
                    className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase"
                    style={{ border: `1px solid ${st.color}`, color: st.color }}
                  >
                    {c.status === 'pending_approval' ? <Clock3 size={9} /> : c.status === 'approved' ? <Check size={9} /> : <X size={9} />}
                    {st.label}
                  </span>
                </div>
                <p className="text-[10px] text-muted mb-2">
                  {c.topic} · {c.facts.length} facts · submitted by {c.submittedBy}
                </p>
                {c.status === 'pending_approval' && !canApprove && (
                  <p className="text-[10px] flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                    <Lock size={10} /> Locked — switch to Teacher or Content Admin to review
                  </p>
                )}
                {c.status === 'pending_approval' && canApprove && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => act(c.id, 'approved')}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold"
                      style={{ background: 'rgba(77, 191, 138, 0.15)', border: '1px solid #4dbf8a', color: '#4dbf8a' }}
                    >
                      <Check size={12} /> Approve
                    </button>
                    <button
                      onClick={() => act(c.id, 'rejected')}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold"
                      style={{ background: 'rgba(232, 93, 93, 0.12)', border: '1px solid #e85d5d', color: '#e85d5d' }}
                    >
                      <X size={12} /> Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {submitError && (
        <div className="surface p-3" style={{ border: '1px solid var(--color-warning, #e8b04d)' }}>
          <p className="text-xs font-semibold" style={{ color: 'var(--color-warning, #e8b04d)' }}>{submitError}</p>
        </div>
      )}
      {denied && (
        <div className="surface p-3" style={{ border: '1px solid var(--color-error, #e85d5d)' }}>
          <p className="text-xs font-semibold" style={{ color: 'var(--color-error, #e85d5d)' }}>{denied}</p>
        </div>
      )}
    </div>
  );
}

// ---------- Tab (d): Audit Log (content_admin only, R4) ----------

function AuditTab({ role }: { role: Role }) {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const pre = guardedLoadAuditLog(role);
    if (!pre.allowed) {
      setEntries(null);
      setNotice(pre.status === 429 ? '429 — Too Many Requests: slow down and retry in a minute.' : null);
      return;
    }
    setNotice(null);
    void loadAuditLog(role).then((res) => {
      if (alive) setEntries(res.allowed ? res.entries : null);
    });
    return () => {
      alive = false;
    };
  }, [role]);

  const guard = requireRole(role, ['content_admin']);
  if (!guard.allowed) {
    return (
      <div className="surface p-4 ornament-border">
        <div className="flex items-center gap-2 mb-2">
          <Lock size={15} style={{ color: 'var(--color-error, #e85d5d)' }} />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Audit Log — Restricted</p>
        </div>
        <p className="text-sm font-bold" style={{ color: 'var(--color-error, #e85d5d)' }}>
          {guard.status} · {guard.error}
        </p>
        <p className="text-[11px] text-muted mt-1">
          Only the content_admin role can view the audit trail. Switch roles in the Approval Queue tab.
        </p>
      </div>
    );
  }

  return (
    <div className="surface p-4 ornament-border">
      <div className="flex items-center gap-2 mb-3">
        <ScrollText size={15} style={{ color: 'var(--color-primary)' }} />
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Audit Log — content_admin</p>
      </div>
      <div className="space-y-2">
        {notice && (
          <div className="surface-alt rounded-lg px-3 py-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--color-warning, #e8b04d)' }}>{notice}</p>
          </div>
        )}
        {entries === null && !notice && <p className="text-xs text-muted">Loading…</p>}
        {entries !== null && entries.length === 0 && (
          <p className="text-xs text-muted">No audit activity yet — approve or reject a card as teacher/content_admin.</p>
        )}
        {entries?.map((e) => (
          <div key={e.id} className="surface-alt rounded-lg px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold min-w-0 truncate" style={{ color: 'var(--color-text)' }}>
                {e.action.replace(/_/g, ' ')}
              </p>
              <p className="text-[10px] text-muted flex-shrink-0">
                {new Date(e.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <p className="text-[10px] text-muted">
              {e.user}{e.role ? ` (${e.role})` : ''} · target {e.target}{e.detail ? ` · ${e.detail}` : ''}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Main screen ----------

export default function R3AdminScreen({ onBack }: R3AdminScreenProps) {
  const [tab, setTab] = useState<Tab>('gain');
  const [cards, setCards] = useState<ContentCard[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [teacherCards, setTeacherCards] = useState<TeacherCard[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [session, setSession] = useState(getLocalSession());
  const role: Role = session?.role ?? 'learner';
  const actor = session?.actor ?? 'Current User';
  const refreshedForDemo = useRef(false);
  const loaded = useRef(false);

  const handleDemoLogin = (r: Role) => {
    const next = demoLogin(actor, r);
    setSession(next);
    void recordAudit({
      user: next.actor,
      role: next.role,
      action: r === (session?.role ?? 'learner') ? AUDIT_ACTIONS.login : AUDIT_ACTIONS.roleSwitch,
      target: next.actor,
      detail: `role=${next.role}`,
    });
  };

  const refresh = async () => {
    const [a, tc] = await Promise.all([loadAttempts(), loadTeacherCards()]);
    setAttempts(a);
    setTeacherCards(tc);
    loaded.current = true;
  };

  useEffect(() => {
    void refresh();
  }, []);

  // Build playable card list: baseline cards + approved teacher submissions
  useEffect(() => {
    import('@/engine/contentCards').then(({ fallbackCards }) => {
      const approved = teacherCards
        .filter((c) => c.status === 'approved')
        .map(teacherCardToContentCard);
      setCards([...approved, ...fallbackCards]);
    });
  }, [teacherCards]);

  const gains = useMemo(() => computeGains(attempts), [attempts]);
  const cohort = useMemo(() => computeCohortStats(gains), [gains]);
  const topics = useMemo(() => computeWeakTopics(attempts, cards), [attempts, cards]);

  const handleSeed = async () => {
    setSeeding(true);
    await seedDemoCohort(cards);
    await refresh();
    setSeeding(false);
  };

  // Auto-seed the demo cohort once so judges see metrics immediately
  useEffect(() => {
    if (!refreshedForDemo.current && loaded.current && !isDemoCohortSeeded(attempts)) {
      refreshedForDemo.current = true;
      void handleSeed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, loaded]);

  const tabs: { key: Tab; label: string; icon: typeof TrendingUp }[] = [
    { key: 'gain', label: 'Pre/Post & Gain', icon: GraduationCap },
    { key: 'topics', label: 'Weak Topics', icon: TrendingUp },
    { key: 'queue', label: 'Approval Queue', icon: ClipboardCheck },
    { key: 'audit', label: 'Audit Log', icon: ScrollText },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="btn-ghost p-2">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Learning Gain & Content Admin</h1>
          <p className="text-xs text-muted">HackWithAditya 2026 · Team HWA26-5K4U · Varahi Heritage</p>
        </div>
        <div className="ml-auto flex-shrink-0">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide"
            style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-primary)' }}
          >
            <ShieldCheck size={11} /> R3
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 mb-4">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold transition-all"
            style={
              tab === t.key
                ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                : { background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }
            }
          >
            <t.icon size={13} className="flex-shrink-0" />
            <span className="truncate">{t.label}</span>
          </button>
        ))}
      </div>

      {tab === 'gain' && (
        <GainTab
          cards={cards}
          attempts={attempts}
          gains={gains}
          cohort={cohort}
          onSeed={handleSeed}
          seeding={seeding}
          onAttemptSaved={refresh}
          role={role}
          actor={actor}
        />
      )}
      {tab === 'topics' && <TopicsTab topics={topics} maxScore={10} />}
      {tab === 'queue' && (
        <QueueTab
          cards={teacherCards}
          role={role}
          actor={actor}
          onSelectRole={handleDemoLogin}
          onRefresh={refresh}
        />
      )}
      {tab === 'audit' && <AuditTab role={role} />}

      {/* Demo data notice */}
      <p className="text-[10px] text-muted mt-4 text-center">
        Demo/Synthetic data — no PII. Learner names like "{DEMO_LEARNERS[0]}" are generated placeholders.
      </p>
    </div>
  );
}
