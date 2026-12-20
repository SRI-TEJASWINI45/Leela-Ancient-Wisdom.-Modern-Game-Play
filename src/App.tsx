import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import NavBar from '@/components/NavBar';
import AuthScreen from '@/screens/AuthScreen';
import LandingPage from '@/screens/LandingPage';
import MitraChat from '@/screens/MitraChat';
import GameLibrary from '@/screens/GameLibrary';
import AdventureBook from '@/screens/AdventureBook';
import QuizArena from '@/screens/QuizArena';
import VedicMatch from '@/screens/VedicMatch';
import CombatArena from '@/screens/CombatArena';
import Subjects from '@/screens/Subjects';
import ProfileScreen from '@/screens/ProfileScreen';
import Leaderboard from '@/screens/Leaderboard';
import Leagues from '@/screens/Leagues';
import MahabharatModule from '@/screens/MahabharatModule';
import QuranModule from '@/screens/QuranModule';
import BibleModule from '@/screens/BibleModule';
import DiscoverScreen from '@/screens/DiscoverScreen';
import LevelUpNotification from '@/components/LevelUpNotification';
import { Suspense, lazy } from 'react';
import { WifiOff } from 'lucide-react';
import { getLocalSession, demoLogout } from '@/security/rbac';
import type { ThemeName } from '@/lib/supabase';
import type { Language } from '@/lib/i18n';

const R1Hub = lazy(() => import('@/screens/R1Hub'));
const R2Lab = lazy(() => import('@/screens/R2Lab'));
const R3AdminScreen = lazy(() => import('@/screens/R3AdminScreen'));
const SourcePreview = lazy(() => import('@/screens/SourcePreview'));
const CustomCardStudio = lazy(() => import('@/screens/CustomCardStudio'));

export type Page = 'games' | 'auth' | 'mitra' | 'subjects' | 'profile' | 'leaderboard' | 'leagues' | 'combat-arena' | 'mahabharat' | 'quran' | 'bible' | 'discover' | 'r1-hub' | 'r2-lab' | 'r3-gain' | 'source-preview' | 'studio-custom-card';

function AppContent() {
  const { session, profile, loading } = useAuth();
  const { themeName, setTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const [showLanding, setShowLanding] = useState(true);
  const [page, setPage] = useState<Page>('games');
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [levelUpLevel, setLevelUpLevel] = useState<number | null>(null);

  // Sync theme from user profile when it loads
  useEffect(() => {
    if (profile?.theme && profile.theme !== themeName) {
      setTheme(profile.theme as ThemeName);
    }
  }, [profile?.theme]);

  // Sync language from user profile
  useEffect(() => {
    if (profile?.language) {
      setLanguage(profile.language as Language);
    }
  }, [profile?.language]);

  // Auto-dismiss level-up notification
  useEffect(() => {
    if (levelUpLevel !== null) {
      const timer = setTimeout(() => setLevelUpLevel(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [levelUpLevel]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
      </div>
    );
  }

  // Not signed in — but an offline demo session (chosen on the auth screen)
  // enters the app without a real backend session.
  if (!session) {
    if (showLanding) {
      return <LandingPage onGetStarted={() => setShowLanding(false)} />;
    }
    const demo = getLocalSession();
    if (demo && page !== 'auth') {
      return <DemoAppShell name={demo.actor} onSignOut={() => { demoLogout(); setPage('auth'); }} onPage={setPage} page={page} />;
    }
    return <AuthScreen />;
  }

  // Profile fetch in progress
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
      </div>
    );
  }

  // Onboarding not complete — show Mitra chat
  if (!profile.onboarding_complete && page !== 'mitra') {
    return (
      <div className="min-h-screen">
        <MitraChat
          onComplete={() => setPage('games')}
          onSkip={() => setPage('games')}
        />
        {levelUpLevel && (
          <LevelUpNotification level={levelUpLevel} onClose={() => setLevelUpLevel(null)} />
        )}
      </div>
    );
  }

  // Active game
  if (activeGame) {
    const handleBack = () => setActiveGame(null);
    if (activeGame === 'adventure-book') return <AdventureBook onBack={handleBack} />;
    if (activeGame === 'quiz-arena') return <QuizArena onBack={handleBack} />;
    if (activeGame === 'puzzle-match') return <VedicMatch onBack={handleBack} />;
  }

  // Active cultural module
  if (activeModule) {
    const handleModuleBack = () => setActiveModule(null);
    if (activeModule === 'mahabharat') return <MahabharatModule onBack={handleModuleBack} />;
    if (activeModule === 'quran') return <QuranModule onBack={handleModuleBack} />;
    if (activeModule === 'bible') return <BibleModule onBack={handleModuleBack} />;
  }

  // Main app
  return (
    <div className="min-h-screen">
      <NavBar current={page} onNavigate={(p) => { setPage(p); setActiveGame(null); }} />

      {page === 'games' && (
        <GameLibrary
          onPlay={(gameId) => setActiveGame(gameId)}
          onNavigate={(p) => setPage(p)}
        />
      )}

      {page === 'mitra' && (
        <MitraChat
          onComplete={() => setPage('games')}
          onSkip={() => setPage('games')}
        />
      )}

      {page === 'subjects' && <Subjects onNavigate={(p) => setPage(p)} />}

      {page === 'leaderboard' && (
        <Leaderboard onBack={() => setPage('games')} onNavigate={(p) => setPage(p)} />
      )}

      {page === 'leagues' && (
        <Leagues onBack={() => setPage('games')} onNavigate={(p) => setPage(p)} />
      )}

      {page === 'combat-arena' && <CombatArena onBack={() => setPage('games')} />}

      {page === 'mahabharat' && <MahabharatModule onBack={() => setPage('games')} />}

      {page === 'quran' && <QuranModule onBack={() => setPage('games')} />}

      {page === 'bible' && <BibleModule onBack={() => setPage('games')} />}

      {page === 'profile' && <ProfileScreen onNavigate={(p) => setPage(p)} />}

      {page === 'discover' && <DiscoverScreen onBack={() => setPage('games')} onNavigate={(p) => setPage(p)} />}

      {page === 'r1-hub' && (
        <Suspense fallback={
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
          </div>
        }>
          <R1Hub onBack={() => setPage('games')} onNavigate={(p) => setPage(p)} />
        </Suspense>
      )}

      {page === 'r2-lab' && (
        <Suspense fallback={
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
          </div>
        }>
          <R2Lab onBack={() => setPage('games')} />
        </Suspense>
      )}

      {page === 'r3-gain' && (
        <Suspense fallback={
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
          </div>
        }>
          <R3AdminScreen onBack={() => setPage('games')} />
        </Suspense>
      )}

      {page === 'source-preview' && (
        <Suspense fallback={
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
          </div>
        }>
          <SourcePreview onBack={() => setPage('games')} />
        </Suspense>
      )}

      {page === 'studio-custom-card' && (
        <Suspense fallback={
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
          </div>
        }>
          <CustomCardStudio onBack={() => setPage('games')} />
        </Suspense>
      )}

      {/* Level-up notification overlay */}
      {levelUpLevel && (
        <LevelUpNotification level={levelUpLevel} onClose={() => setLevelUpLevel(null)} />
      )}

      {/* Footer credit */}
      <footer className="hidden md:block py-3 text-center border-t" style={{ borderColor: 'var(--color-border)' }}>
        <p className="text-[10px] text-muted opacity-60 leading-relaxed">
          Ch Sri Tejaswini – Founder &amp; CEO · B. Lahari Priya – HOR · K. Sai Siddhu – CPO · D. Satya Santosh – CCO
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
          <AppContent />
        </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// Offline demo shell: full app chrome without a real backend session. Reuses
// the same screens; profile-dependent features fall back to demo defaults.
function DemoAppShell({ name, page, onPage, onSignOut }: {
  name: string;
  page: Page;
  onPage: (p: Page) => void;
  onSignOut: () => void;
}) {
  return (
    <div className="min-h-screen">
      <div
        className="px-4 py-1.5 flex items-center gap-2 text-[11px] font-semibold"
        style={{ background: 'var(--color-surface-alt)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
      >
        <WifiOff size={12} className="flex-shrink-0" />
        <span className="min-w-0 truncate">Offline Demo Mode — {name} (no backend connection; progress not saved)</span>
        <button onClick={onSignOut} className="ml-auto flex-shrink-0 underline" style={{ color: 'var(--color-primary)' }}>
          Exit Demo
        </button>
      </div>
      <NavBar current={page} onNavigate={onPage} />
      {page === 'games' && <GameLibrary onPlay={() => {}} onNavigate={onPage} />}
      {page === 'mitra' && <MitraChat onComplete={() => onPage('games')} onSkip={() => onPage('games')} />}
      {page === 'subjects' && <Subjects onNavigate={onPage} />}
      {page === 'leaderboard' && <Leaderboard onBack={() => onPage('games')} onNavigate={onPage} />}
      {page === 'leagues' && <Leagues onBack={() => onPage('games')} onNavigate={onPage} />}
      {page === 'combat-arena' && <CombatArena onBack={() => onPage('games')} />}
      {page === 'mahabharat' && <MahabharatModule onBack={() => onPage('games')} />}
      {page === 'quran' && <QuranModule onBack={() => onPage('games')} />}
      {page === 'bible' && <BibleModule onBack={() => onPage('games')} />}
      {page === 'profile' && <ProfileScreen onNavigate={onPage} />}
      {page === 'discover' && <DiscoverScreen onBack={() => onPage('games')} onNavigate={onPage} />}
      {page === 'r2-lab' && (
        <Suspense fallback={<Spinner />}>
          <R2Lab onBack={() => onPage('games')} />
        </Suspense>
      )}
      {page === 'r3-gain' && (
        <Suspense fallback={<Spinner />}>
          <R3AdminScreen onBack={() => onPage('games')} />
        </Suspense>
      )}
      {page === 'source-preview' && (
        <Suspense fallback={<Spinner />}>
          <SourcePreview onBack={() => onPage('games')} />
        </Suspense>
      )}
      {page === 'studio-custom-card' && (
        <Suspense fallback={<Spinner />}>
          <CustomCardStudio onBack={() => onPage('games')} />
        </Suspense>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
      <div className="w-12 h-12 rounded-full animate-spin" style={{ borderTop: '2px solid var(--color-primary)' }} />
    </div>
  );
}
