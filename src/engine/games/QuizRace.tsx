import { useState, useEffect, useMemo } from 'react';
import type { ContentCard } from '@/engine/contentCards';
import { buildQuiz, type QuizItem } from '@/engine/cardToGames';
import { loadElo, recordEloAnswer, difficultyForElo, DEFAULT_ELO, type EloState } from '@/engine/eloEngine';
import { guardedRecordEloAnswer, guardedSimulate, type Difficulty } from '@/security/actionGuards';
import { useAuth } from '@/context/AuthContext';
import { Timer, Zap, Check, X, ArrowRight, RotateCcw, Gauge, TrendingUp, TrendingDown, Minus, ShieldAlert } from 'lucide-react';

interface QuizRaceProps {
  card: ContentCard;
  onExit: () => void;
  onFinish: (score: number, correct: number, total: number) => void;
}

const ROUND_SECONDS = 20;

// Item difficulty cycles deterministically over the card's fact order; a streak
// step reorders remaining questions so the NEXT item matches the new band.
const ITEM_DIFFICULTY: Difficulty[] = ['easy', 'medium', 'hard'];

export default function QuizRace({ card, onExit, onFinish }: QuizRaceProps) {
  const { profile } = useAuth();
  const userId = profile?.id || null;
  const [questions, setQuestions] = useState<QuizItem[]>(() => buildQuiz(card));
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [done, setDone] = useState(false);
  const [elo, setElo] = useState<EloState | null>(null);
  const [stepNote, setStepNote] = useState<'up' | 'down' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const itemDifficulty = useMemo(() => {
    const m = new Map<string, Difficulty>();
    buildQuiz(card).forEach((q, i) => m.set(q.id, ITEM_DIFFICULTY[i % 3]));
    return m;
  }, [card]);
  const diffOf = (id: string): Difficulty => itemDifficulty.get(id) ?? 'medium';

  useEffect(() => {
    let live = true;
    loadElo(userId).then((e) => { if (live) setElo(e); });
    return () => { live = false; };
  }, [userId]);

  const q: QuizItem | undefined = questions[qi];

  // On a difficulty step, reorder upcoming questions to match the new band:
  // stepped down → easiest next; stepped up → hardest next; otherwise shuffle.
  const reshuffleRemaining = (from: number, dir?: 'up' | 'down') => {
    setQuestions((prev) => {
      const rest = prev.slice(from);
      if (dir === 'down' || dir === 'up') {
        const rank: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };
        rest.sort((a, b) => {
          const d = rank[diffOf(a.id)] - rank[diffOf(b.id)];
          return dir === 'down' ? d : -d;
        });
      } else {
        for (let i = rest.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [rest[i], rest[j]] = [rest[j], rest[i]];
        }
      }
      return [...prev.slice(0, from), ...rest];
    });
  };

  const applyAnswer = async (isRight: boolean) => {
    const difficulty: Difficulty = difficultyForElo(elo?.eloRating ?? DEFAULT_ELO);
    const guard = guardedRecordEloAnswer(isRight, difficulty);
    if (!guard.allowed) {
      setBanner(`${guard.status} — ${guard.error}: too many answers too fast. Try again shortly.`);
      return;
    }
    const res = await recordEloAnswer(userId, isRight, difficulty);
    setElo(res);
    if (res.stepped) {
      setStepNote(res.stepped);
      reshuffleRemaining(qi + 1, res.stepped);
    }
  };

  const simulate = async (isRight: boolean) => {
    if (picked !== null || done) return;
    const guard = guardedSimulate();
    if (!guard.allowed) {
      setBanner(`${guard.status} — ${guard.error}: demo simulations are limited. Wait a minute and try again.`);
      return;
    }
    let last: Awaited<ReturnType<typeof recordEloAnswer>> = elo
      ? { ...elo, stepped: null }
      : { eloRating: DEFAULT_ELO, rightStreak: 0, wrongStreak: 0, stepped: null };
    for (let i = 0; i < 3; i++) {
      last = await recordEloAnswer(userId, isRight, difficultyForElo(last.eloRating));
    }
    setElo(last);
    if (last.stepped) {
      setStepNote(last.stepped);
      reshuffleRemaining(qi + 1, last.stepped);
    }
  };

  const nextLabel = elo
    ? elo.rightStreak === 2 ? 'Harder' : elo.wrongStreak === 2 ? 'Easier' : 'Steady'
    : 'Steady';

  useEffect(() => {
    if (done || picked !== null) return;
    if (secondsLeft <= 0) {
      setPicked(-1);
      setCombo(0);
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, picked, done]);

  const handlePick = (idx: number) => {
    if (picked !== null || !q) return;
    setPicked(idx);
    const isRight = idx === q.answerIndex;
    if (isRight) {
      const speedBonus = secondsLeft > 12 ? 30 : secondsLeft > 6 ? 15 : 5;
      setScore((s) => s + 50 + speedBonus + combo * 10);
      setCorrect((c) => c + 1);
      setCombo((c) => c + 1);
    } else {
      setCombo(0);
    }
    void applyAnswer(isRight);
  };

  const handleNext = () => {
    if (qi + 1 >= questions.length) {
      setDone(true);
      onFinish(score, correct, questions.length);
    } else {
      setQi(qi + 1);
      setPicked(null);
      setSecondsLeft(ROUND_SECONDS);
    }
  };

  if (done) {
    return (
      <div className="surface p-6 text-center animate-fade-in-up ornament-border">
        <div className="text-5xl mb-3">{correct === questions.length ? '🏆' : '📋'}</div>
        <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--color-text)' }}>Round Summary</h2>
        <p className="text-sm text-muted mb-4">
          {correct} of {questions.length} correct
        </p>
        <p className="text-3xl font-bold glow-text-gold mb-6" style={{ color: 'var(--color-primary)' }}>{score} pts</p>
        <button onClick={onExit} className="btn-primary w-full justify-center text-sm">
          <RotateCcw size={16} />
          Back to Hub
        </button>
      </div>
    );
  }

  if (!q) return null;

  const isRight = picked === q.answerIndex;

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="flex items-center justify-between surface p-3">
        <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
          <Timer size={14} style={{ color: secondsLeft <= 5 ? 'var(--color-error, #e85d5d)' : 'var(--color-primary)' }} />
          {secondsLeft}s
        </div>
        <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--color-primary)' }}>
          <Zap size={14} />
          {combo > 1 ? `${combo}x combo` : `${score} pts`}
        </div>
        <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {qi + 1}/{questions.length}
        </div>
      </div>

      {/* Guard banner (400/403/429) */}
      {banner && (
        <div className="surface px-3 py-2 flex items-center gap-2" style={{ border: '1px solid var(--color-warning, #e8b04d)' }}>
          <ShieldAlert size={14} className="flex-shrink-0" style={{ color: 'var(--color-warning, #e8b04d)' }} />
          <p className="text-xs flex-1 min-w-0" style={{ color: 'var(--color-text)' }}>{banner}</p>
          <button onClick={() => setBanner(null)} className="flex-shrink-0 text-[10px] font-semibold" style={{ color: 'var(--color-text-muted)' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Adaptive difficulty badge */}
      {elo && (
        <div className="flex items-center justify-between surface px-3 py-2 text-xs animate-fade-in-up">
          <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--color-primary)' }}>
            <Gauge size={14} />
            Elo {elo.eloRating}
          </div>
          <div className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
            <span style={{ color: '#4dbf8a' }}>R{elo.rightStreak}</span>
            <span style={{ color: '#e85d5d' }}>W{elo.wrongStreak}</span>
          </div>
          <div className="flex items-center gap-1 font-medium"
            style={{ color: nextLabel === 'Harder' ? '#4dbf8a' : nextLabel === 'Easier' ? '#e85d5d' : 'var(--color-text-muted)' }}>
            {nextLabel === 'Harder' ? <TrendingUp size={13} /> : nextLabel === 'Easier' ? <TrendingDown size={13} /> : <Minus size={13} />}
            Next: {nextLabel}
          </div>
        </div>
      )}

      {/* Difficulty step feedback */}
      {stepNote && (
        <p className="text-xs text-center animate-fade-in-up"
          style={{ color: stepNote === 'up' ? '#4dbf8a' : '#e85d5d' }}>
          {stepNote === 'up' ? 'Difficulty stepped up — harder questions next' : 'Difficulty stepped down — easier questions next'}
        </p>
      )}

      {/* Demo controls */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => void simulate(true)}
          disabled={picked !== null || done}
          className="px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all disabled:opacity-50"
          style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          Simulate 3 Right
        </button>
        <button
          onClick={() => void simulate(false)}
          disabled={picked !== null || done}
          className="px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all disabled:opacity-50"
          style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          Simulate 3 Wrong
        </button>
      </div>

      {/* Timer bar */}
      <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
        <div className="h-full transition-all duration-1000"
          style={{ width: `${(secondsLeft / ROUND_SECONDS) * 100}%`, background: 'var(--color-primary)' }} />
      </div>

      {/* Question */}
      <div className="surface p-5 ornament-border">
        <p className="text-xs text-muted mb-2">{card.title}</p>
        <h3 className="text-base font-semibold leading-relaxed" style={{ color: 'var(--color-text)' }}>
          {q.question}
        </h3>
      </div>

      {/* Options */}
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answerIndex;
          const showState = picked !== null;
          return (
            <button
              key={i}
              onClick={() => handlePick(i)}
              disabled={picked !== null}
              className="w-full text-left p-4 rounded-xl transition-all text-sm leading-relaxed"
              style={{
                background: showState && isAnswer
                  ? 'rgba(77, 191, 138, 0.15)'
                  : showState && picked === i
                    ? 'rgba(232, 93, 93, 0.15)'
                    : 'var(--color-surface)',
                border: `1.5px solid ${showState && isAnswer
                  ? '#4dbf8a'
                  : showState && picked === i
                    ? '#e85d5d'
                    : 'var(--color-border)'}`,
                color: 'var(--color-text)',
              }}
            >
              <div className="flex items-start gap-2">
                <span className="flex-shrink-0 mt-0.5">
                  {showState && isAnswer ? <Check size={16} color="#4dbf8a" />
                    : showState && picked === i ? <X size={16} color="#e85d5d" />
                    : null}
                </span>
                {opt}
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback + citation */}
      {picked !== null && (
        <div className="surface p-4 animate-fade-in-up" style={{ background: 'var(--color-surface-alt)' }}>
          <p className="text-sm font-medium mb-1" style={{ color: picked === -1 ? '#e85d5d' : isRight ? '#4dbf8a' : '#e85d5d' }}>
            {picked === -1 ? 'Time is up!' : isRight ? 'Correct!' : 'Not quite'}
          </p>
          <p className="text-xs text-muted">{q.citation}</p>
          <button onClick={handleNext} className="btn-primary w-full justify-center text-sm mt-3">
            {qi + 1 >= questions.length ? 'Finish' : 'Next'}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
