import { useState, useEffect, Suspense, lazy } from 'react';
import { loadContentCards, type ContentCard } from '@/engine/contentCards';
import { loadR1Progress, recordR1Round, type R1GameState } from '@/engine/r1Progress';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Zap, Grid3X3, Clock, ListOrdered, RefreshCw } from 'lucide-react';

const QuizRace = lazy(() => import('@/engine/games/QuizRace'));
const MatchPairs = lazy(() => import('@/engine/games/MatchPairs'));
const TimelineOrder = lazy(() => import('@/engine/games/TimelineOrder'));

interface R1HubProps {
  onBack: () => void;
}

type GameKey = 'quiz-race' | 'match-pairs' | 'timeline-order';

function GameSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-12 rounded-xl" style={{ background: 'var(--color-surface-alt)' }} />
      <div className="h-24 rounded-xl" style={{ background: 'var(--color-surface-alt)' }} />
      <div className="h-14 rounded-xl" style={{ background: 'var(--color-surface-alt)' }} />
      <div className="h-14 rounded-xl" style={{ background: 'var(--color-surface-alt)' }} />
      <div className="h-14 rounded-xl" style={{ background: 'var(--color-surface-alt)' }} />
    </div>
  );
}

export default function R1Hub({ onBack }: R1HubProps) {
  const { profile } = useAuth();
  const userId = profile?.id || null;
  const [cards, setCards] = useState<ContentCard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [game, setGame] = useState<GameKey | null>(null);
  const [progress, setProgress] = useState<R1GameState>({ points: 0, streak: 0, bestStreak: 0, level: 1, rounds: [] });

  useEffect(() => {
    let live = true;
    loadContentCards().then((c) => { if (live) setCards(c); });
    loadR1Progress(userId).then((p) => { if (live) setProgress(p); });
    return () => { live = false; };
  }, [userId]);

  const card = cards[cardIndex];

  const handleFinish = async (score: number, correct: number, total: number) => {
    if (!card) return;
    const updated = await recordR1Round(userId, game || 'quiz-race', card.id, score, correct, total);
    setProgress(updated);
  };

  const handleExitGame = () => {
    setGame(null);
    loadR1Progress(userId).then(setProgress);
  };

  if (cards.length === 0) {
    return (
      <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8">
        <GameSkeleton />
      </div>
    );
  }

  const games: { key: GameKey; title: string; desc: string; icon: typeof Zap; gradient: string }[] = [
    { key: 'quiz-race', title: 'Quiz Race', desc: 'Beat the clock, build combos', icon: Zap, gradient: 'linear-gradient(135deg, #e8b04d, #c47a1e)' },
    { key: 'match-pairs', title: 'Match the Pairs', desc: 'Link concepts to their facts', icon: Grid3X3, gradient: 'linear-gradient(135deg, #4dbf8a, #1a6e4a)' },
    { key: 'timeline-order', title: 'Timeline Ordering', desc: 'Arrange events chronologically', icon: Clock, gradient: 'linear-gradient(135deg, #6d7dff, #3a3a8c)' },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-2xl mx-auto p-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={game ? () => setGame(null) : onBack} className="btn-ghost p-2">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
            {game ? games.find((g) => g.key === game)?.title : 'Micro-Games'}
          </h1>
          <p className="text-xs text-muted">Three games, one content card</p>
        </div>
      </div>

      {game && card ? (
        <Suspense fallback={<GameSkeleton />}>
          {game === 'quiz-race' && <QuizRace card={card} onExit={handleExitGame} onFinish={handleFinish} />}
          {game === 'match-pairs' && <MatchPairs card={card} onExit={handleExitGame} onFinish={handleFinish} />}
          {game === 'timeline-order' && <TimelineOrder card={card} onExit={handleExitGame} onFinish={handleFinish} />}
        </Suspense>
      ) : (
        <>
          {/* Player strip */}
          <div className="surface p-4 mb-4 ornament-border animate-fade-in-up">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Points</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-primary)' }}>{progress.points}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Streak</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-text)' }}>{progress.streak}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Best</p>
                <p className="text-base font-bold" style={{ color: 'var(--color-text)' }}>{progress.bestStreak}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted uppercase tracking-wide">Level</p>
                <p className="text-base font-bold glow-text-gold" style={{ color: 'var(--color-primary)' }}>L{progress.level}</p>
              </div>
            </div>
            {/* Level progress bar */}
            <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
              <div className="h-full transition-all" style={{
                width: `${Math.min(100, ((progress.points % 500) / 500) * 100)}%`,
                background: 'var(--color-primary)',
              }} />
            </div>
          </div>

          {/* Card switcher */}
          <div className="surface p-4 mb-4 animate-fade-in-up">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Content Card</p>
              <RefreshCw size={14} className="text-muted" />
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {cards.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setCardIndex(i)}
                  className="flex-shrink-0 px-3 py-2 rounded-lg text-xs font-medium transition-all max-w-[160px] truncate"
                  style={i === cardIndex
                    ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                    : { background: 'var(--color-surface-alt)', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}
                >
                  {c.title}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted mt-2">{card?.topic} • {card?.facts.length} facts</p>
          </div>

          {/* Game launcher grid */}
          <div className="grid gap-3">
            {games.map((g) => {
              const Icon = g.icon;
              return (
                <button
                  key={g.key}
                  onClick={() => setGame(g.key)}
                  className="surface p-4 flex items-center gap-4 text-left transition-all hover:scale-[1.01]"
                >
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: g.gradient }}>
                    <Icon size={22} color="white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>{g.title}</h3>
                    <p className="text-xs text-muted">{g.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Recent rounds */}
          {progress.rounds.length > 0 && (
            <div className="surface p-4 mt-4 animate-fade-in-up">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Recent Rounds</p>
              <div className="space-y-1.5">
                {progress.rounds.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="capitalize" style={{ color: 'var(--color-text)' }}>
                      {r.gameId.replace(/-/g, ' ')}
                    </span>
                    <span style={{ color: 'var(--color-text-muted)' }}>
                      {r.correct}/{r.total} • {r.score} pts
                    </span>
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
