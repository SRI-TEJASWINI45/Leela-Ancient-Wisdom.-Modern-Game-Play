import { useState, useMemo } from 'react';
import type { ContentCard } from '@/engine/contentCards';
import { buildTimeline, checkTimelineOrder, type TimelineItem } from '@/engine/cardToGames';
import { ArrowUp, ArrowDown, Check, X, RotateCcw, Sparkles } from 'lucide-react';

interface TimelineOrderProps {
  card: ContentCard;
  onExit: () => void;
  onFinish: (score: number, correct: number, total: number) => void;
}

export default function TimelineOrder({ card, onExit, onFinish }: TimelineOrderProps) {
  const items = useMemo(() => buildTimeline(card), [card]);
  const [order, setOrder] = useState<string[]>(() => items.map((it) => it.id));
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const byId = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const move = (idx: number, dir: -1 | 1) => {
    if (submitted) return;
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
  };

  const handleSubmit = () => {
    const ok = checkTimelineOrder(items, order);
    setSubmitted(true);
    if (ok) {
      const earned = 100;
      setScore(earned);
      onFinish(earned, items.length, items.length);
    } else {
      onFinish(0, 0, items.length);
    }
  };

  const correct = submitted && checkTimelineOrder(items, order);

  return (
    <div className="space-y-4">
      <div className="surface p-4 ornament-border">
        <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>Timeline Ordering</h3>
        <p className="text-xs text-muted">Arrange the events of "{card.title}" in chronological order using the arrows.</p>
      </div>

      <div className="space-y-2">
        {order.map((id, idx) => {
          const item: TimelineItem | undefined = byId.get(id);
          if (!item) return null;
          return (
            <div key={id} className="surface p-3 flex items-center gap-2"
              style={{
                border: submitted
                  ? correct ? '1.5px solid #4dbf8a' : '1.5px solid var(--color-border)'
                  : '1.5px solid var(--color-border)',
              }}>
              <span className="text-xs font-bold flex-shrink-0 w-6 text-center"
                style={{ color: 'var(--color-primary)' }}>{idx + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text)' }}>{item.claim}</p>
                {submitted && (
                  <p className="text-[10px] text-muted mt-0.5">{item.year} — {item.citation}</p>
                )}
              </div>
              {!submitted && (
                <div className="flex flex-col gap-0.5 flex-shrink-0">
                  <button onClick={() => move(idx, -1)} className="btn-ghost p-1" style={{ padding: '2px' }}>
                    <ArrowUp size={12} />
                  </button>
                  <button onClick={() => move(idx, 1)} className="btn-ghost p-1" style={{ padding: '2px' }}>
                    <ArrowDown size={12} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {submitted && (
        <div className="surface p-4 animate-fade-in-up" style={{ background: 'var(--color-surface-alt)' }}>
          <div className="flex items-center gap-2 mb-1">
            {correct ? <Check size={16} color="#4dbf8a" /> : <X size={16} color="#e85d5d" />}
            <p className="text-sm font-medium" style={{ color: correct ? '#4dbf8a' : '#e85d5d' }}>
              {correct ? 'Perfect order!' : 'Not quite chronological'}
            </p>
          </div>
          {!correct && (
            <p className="text-xs text-muted mb-2">
              Correct order: {[...items].sort((a, b) => a.year - b.year).map((it) => it.year).join(' → ')}
            </p>
          )}
          {correct && (
            <p className="text-2xl font-bold glow-text-gold mb-2" style={{ color: 'var(--color-primary)' }}>+{score} pts</p>
          )}
        </div>
      )}

      {!submitted ? (
        <button onClick={handleSubmit} className="btn-primary w-full justify-center text-sm">
          <Sparkles size={16} />
          Check Order
        </button>
      ) : (
        <button onClick={onExit} className="btn-primary w-full justify-center text-sm">
          <RotateCcw size={16} />
          Back to Hub
        </button>
      )}
    </div>
  );
}
