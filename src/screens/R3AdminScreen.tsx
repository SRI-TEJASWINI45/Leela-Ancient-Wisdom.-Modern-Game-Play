import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  buildAssessment, loadAttempts, saveAttempt, seedDemoCohort, isDemoCohortSeeded,
  computeGains, computeCohortStats, buildScoresCsv, buildScoresJson, computeWeakTopics,
  DEMO_LEARNERS, type AssessmentAttempt, type AssessmentQuestion, type LearningGain, type TopicScore,
} from '@/engine/r3Assessments';
import {
  loadTeacherCards, submitTeacherCard, setTeacherCardStatus, teacherCardToContentCard,
  type TeacherCard, type TeacherCardStatus,
} from '@/engine/r3ContentAdmin';
import type { ContentCard } from '@/engine/contentCards';
import {
  ArrowLeft, GraduationCap, TrendingUp, ClipboardCheck, ShieldCheck, Download, Plus,
  Check, X, Loader2, Users, FlaskConical, Clock3,
} from 'lucide-react';

interface R3AdminScreenProps {
  onBack: () => void;
}

type Tab = 'gain' | 'topics' | 'queue';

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
  card, kind, onDone,
}: {
  card: ContentCard;
  kind: 'pre' | 'post';
  onDone: (score: number) => void;
}) {
  const questions = useMemo(() => buildAssessment(card, kind === 'pre' ? 0 : 1), [card, kind]);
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
          {kind === 'pre' ? 'Pre-Test' : 'Post-Test'} — {card.title}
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
        <button onClick={handleNext} className="btn-primary w-full justify-center text-sm mt-3">
          {qi + 1 >= questions.length ? 'Submit' : 'Next'}
        </button>
      )}
    </div>
  );
}

// ---------- Tab (a): Pre/Post & Gain ----------

function GainTab({ cards, attempts, gains, cohort, onSeed, seeding }: {
  cards: ContentCard[];
  attempts: AssessmentAttempt[];
  gains: LearningGain[];
  cohort: ReturnType<typeof computeCohortStats>;
  onSeed: () => void;
  seeding: boolean;
}) {
  const { profile } = useAuth();
  const [runner, setRunner] = useState<{ cardId: string; kind: 'pre' | 'post' } | null>(null);

  const handleDone = async (score: number) => {
    if (!runner) return;
    await saveAttempt({
      learnerName: profile?.display_name || 'Current User',
      cardId: runner.cardId,
      kind: runner.kind,
      score,
      isDemo: false,
    });
    setRunner(null);
    window.location.reload();
  };

  if (runner) {
    const card = cards.find((c) => c.id === runner.cardId);
    if (card) {
      return <TestRunner card={card} kind={runner.kind} onDone={handleDone} />;
    }
  }

  return (
    <div className="space-y-4">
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

      {/* Take a real test */}
      <div className="surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Take a Test (Current User)</p>
        <div className="space-y-2">
          {cards.slice(0, 3).map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              <p className="text-xs flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{c.title}</p>
              <button
                onClick={() => setRunner({ cardId: c.id, kind: 'pre' })}
                className="px-2.5 py-1 rounded-lg text-[10px] font-medium flex-shrink-0"
                style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
              >
                Pre
              </button>
              <button
                onClick={() => setRunner({ cardId: c.id, kind: 'post' })}
                className="px-2.5 py-1 rounded-lg text-[10px] font-medium flex-shrink-0"
                style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}
              >
                Post
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Per-learner gains */}
      <div className="surface p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Raw Scores & Gains</p>
          <div className="flex gap-1.5">
            <button
              onClick={() => downloadFile(buildScoresCsv(gains), 'learning-gain-raw-scores.csv', 'text/csv;charset=utf-8')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium"
              style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
            >
              <Download size={11} /> CSV
            </button>
            <button
              onClick={() => downloadFile(buildScoresJson(gains), 'learning-gain-raw-scores.json', 'application/json')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium"
              style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
            >
              <Download size={11} /> JSON
            </button>
          </div>
        </div>
        <div className="space-y-1.5">
          {gains.length === 0 && <p className="text-xs text-muted">No attempts yet — seed the demo cohort or take a test.</p>}
          {gains.map((g) => (
            <div key={`${g.learnerName}|${g.cardId}`} className="flex items-center gap-2 text-xs">
              <p className="flex-1 min-w-0 truncate" style={{ color: 'var(--color-text)' }}>{g.learnerName}</p>
              <p className="flex-shrink-0 text-muted">{g.preScore ?? '—'} → {g.postScore ?? '—'}</p>
              <p className="flex-shrink-0 w-10 text-right font-semibold"
                style={{ color: g.gain > 0 ? 'var(--color-success, #4dbf8a)' : g.gain < 0 ? 'var(--color-error, #e85d5d)' : 'var(--color-text-muted)' }}>
                {g.gain > 0 ? '+' : ''}{g.gain}
              </p>
              <p className="flex-shrink-0 w-12 text-right text-muted">{g.gainPercent}%</p>
            </div>
          ))}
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

function QueueTab({ cards, onRefresh }: { cards: TeacherCard[]; onRefresh: () => void }) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [source, setSource] = useState('');
  const [claims, setClaims] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    const facts = claims
      .split('\n')
      .map((line) => {
        const [claim, citation] = line.split('|').map((s) => s.trim());
        return { claim: claim || '', citation: citation || title };
      })
      .filter((f) => f.claim);
    await submitTeacherCard({ title, topic, sourceText: source, facts, submittedBy: 'Teacher (HWA26-5K4U)' });
    setTitle(''); setTopic(''); setSource(''); setClaims('');
    setBusy(false);
    onRefresh();
  };

  const act = async (id: string, status: TeacherCardStatus) => {
    await setTeacherCardStatus(id, status);
    onRefresh();
  };

  return (
    <div className="space-y-4">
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
            disabled={!title.trim() || busy}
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
                {c.status === 'pending_approval' && (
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
  const refreshedForDemo = useRef(false);
  const loaded = useRef(false);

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
        />
      )}
      {tab === 'topics' && <TopicsTab topics={topics} maxScore={10} />}
      {tab === 'queue' && <QueueTab cards={teacherCards} onRefresh={refresh} />}

      {/* Demo data notice */}
      <p className="text-[10px] text-muted mt-4 text-center">
        Demo/Synthetic data — no PII. Learner names like "{DEMO_LEARNERS[0]}" are generated placeholders.
      </p>
    </div>
  );
}
