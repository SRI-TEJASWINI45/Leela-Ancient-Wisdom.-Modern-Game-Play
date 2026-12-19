import { useState, useEffect, useMemo } from 'react';
import type { ContentCard } from '@/engine/contentCards';
import { buildQuiz, type QuizItem } from '@/engine/cardToGames';
import { Timer, Zap, Check, X, ArrowRight, RotateCcw } from 'lucide-react';

interface QuizRaceProps {
  card: ContentCard;
  onExit: () => void;
  onFinish: (score: number, correct: number, total: number) => void;
}

const ROUND_SECONDS = 20;

export default function QuizRace({ card, onExit, onFinish }: QuizRaceProps) {
  const questions = useMemo(() => buildQuiz(card), [card]);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [done, setDone] = useState(false);

  const q: QuizItem | undefined = questions[qi];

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
