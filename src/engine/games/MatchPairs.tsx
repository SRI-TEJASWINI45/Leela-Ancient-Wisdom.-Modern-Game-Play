import { useState, useMemo } from 'react';
import type { ContentCard } from '@/engine/contentCards';
import { buildPairs } from '@/engine/cardToGames';
import { Check, RotateCcw, Zap } from 'lucide-react';

interface MatchPairsProps {
  card: ContentCard;
  onExit: () => void;
  onFinish: (score: number, correct: number, total: number) => void;
}

interface Tile {
  key: string;
  text: string;
  side: 'left' | 'right';
  pairKey: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function MatchPairs({ card, onExit, onFinish }: MatchPairsProps) {
  const pairs = useMemo(() => buildPairs(card), [card]);

  const leftTiles = useMemo<Tile[]>(
    () => shuffle(pairs.map((p) => ({ key: `${p.pairKey}-l`, text: p.left, side: 'left' as const, pairKey: p.pairKey }))),
    [pairs]
  );
  const rightTiles = useMemo<Tile[]>(
    () => shuffle(pairs.map((p) => ({ key: `${p.pairKey}-r`, text: p.right, side: 'right' as const, pairKey: p.pairKey }))),
    [pairs]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const tryMatch = (l: string | null, r: string | null) => {
    if (!l || !r) return;
    setMoves((m) => m + 1);
    if (l === r) {
      const next = new Set(matched);
      next.add(l);
      setMatched(next);
      setStreak((s) => s + 1);
      setScore((s) => s + 40 + streak * 15);
      setSelectedLeft(null);
      setSelectedRight(null);
      if (next.size === pairs.length) {
        setFinished(true);
        onFinish(score + 40 + streak * 15, pairs.length, pairs.length);
      }
    } else {
      setStreak(0);
      setTimeout(() => {
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 600);
    }
  };

  const handleLeft = (pairKey: string) => {
    if (matched.has(pairKey) || finished) return;
    setSelectedLeft(pairKey);
    tryMatch(pairKey, selectedRight);
  };

  const handleRight = (pairKey: string) => {
    if (matched.has(pairKey) || finished) return;
    setSelectedRight(pairKey);
    tryMatch(selectedLeft, pairKey);
  };

  if (finished) {
    return (
      <div className="surface p-6 text-center animate-fade-in-up ornament-border">
        <div className="text-5xl mb-3">🎉</div>
        <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--color-text)' }}>All Pairs Matched!</h2>
        <p className="text-sm text-muted mb-1">{moves} moves</p>
        <p className="text-3xl font-bold glow-text-gold mb-6" style={{ color: 'var(--color-primary)' }}>{score} pts</p>
        <button onClick={onExit} className="btn-primary w-full justify-center text-sm">
          <RotateCcw size={16} />
          Back to Hub
        </button>
      </div>
    );
  }

  const renderTile = (tile: Tile) => {
    const isMatched = matched.has(tile.pairKey);
    const isSelected = tile.side === 'left' ? selectedLeft === tile.pairKey : selectedRight === tile.pairKey;
    return (
      <button
        key={tile.key}
        onClick={() => (tile.side === 'left' ? handleLeft(tile.pairKey) : handleRight(tile.pairKey))}
        disabled={isMatched}
        className="w-full p-3 rounded-xl text-xs leading-relaxed transition-all text-left"
        style={{
          background: isMatched
            ? 'rgba(77, 191, 138, 0.12)'
            : isSelected
              ? 'var(--color-primary)'
              : 'var(--color-surface)',
          border: `1.5px solid ${isMatched ? '#4dbf8a' : isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
          color: isMatched ? '#4dbf8a' : isSelected ? 'var(--color-bg)' : 'var(--color-text)',
          opacity: isMatched ? 0.7 : 1,
        }}
      >
        <div className="flex items-start gap-1.5">
          {isMatched && <Check size={12} className="flex-shrink-0 mt-0.5" />}
          {tile.text}
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="flex items-center justify-between surface p-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
        <span>Moves: {moves}</span>
        <span className="flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
          <Zap size={12} />
          {streak > 1 ? `${streak}x streak` : `${score} pts`}
        </span>
        <span>{matched.size}/{pairs.length} matched</span>
      </div>

      <div className="surface p-4 ornament-border">
        <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text)' }}>Match the Pairs</h3>
        <p className="text-xs text-muted">Tap one item from each column to link it to its fact.</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">{leftTiles.map(renderTile)}</div>
        <div className="space-y-2">{rightTiles.map(renderTile)}</div>
      </div>
    </div>
  );
}
