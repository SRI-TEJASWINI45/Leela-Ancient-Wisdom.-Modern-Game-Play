import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Sparkles, Mail, Lock, User, AlertCircle, Loader2, GraduationCap, ShieldCheck, BookOpen, WifiOff, Volume2 } from 'lucide-react';
import { checkRateLimit, validateEnum } from '@/security/guards';
import { ROLES, demoLogin, type Role } from '@/security/rbac';
import { recordAudit } from '@/security/auditLog';
import { useLanguage } from '@/context/LanguageContext';
import { speak } from '@/lib/speech';

const ROLE_OPTIONS: Array<{ value: Role; label: string; icon: typeof GraduationCap }> = [
  { value: 'learner', label: 'Learner', icon: GraduationCap },
  { value: 'teacher', label: 'Teacher', icon: BookOpen },
  { value: 'content_admin', label: 'Content Admin', icon: ShieldCheck },
];

const AUTH_TIMEOUT_MS = 10_000;

// True for network/CORS/timeout failures — the cases where an offline demo
// fallback makes sense. Auth errors (wrong password, user exists) stay errors.
function isNetworkFailure(message: string): boolean {
  return /failed to fetch|networkerror|fetch failed|timed??out|timeout|aborted|unreachable|err_name_not_resolved|err_connection/i.test(message);
}

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const { language } = useLanguage();
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<Role>('learner');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [offlineBlocked, setOfflineBlocked] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Sliding-window rate limit (5 attempts / minute per mode) — 429 banner, never throws
    const rl = checkRateLimit(`auth-${mode}`, 5, 60_000);
    if (!rl.allowed) {
      setError(
        rl.status === 429
          ? 'Too many attempts. Please wait a minute and try again.'
          : rl.error || 'Invalid input',
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!validateEnum(role, ROLES)) {
      setError('Please choose a valid role.');
      return;
    }

    setLoading(true);

    const result =
      mode === 'signup'
        ? await signUp(email.trim(), password, displayName.trim() || 'Explorer', role)
        : await signIn(email.trim(), password);

    if (result.error) {
      if (isNetworkFailure(result.error)) {
        // Connection problem — offer the offline demo fallback, never dump
        // raw fetch/token errors into the UI or console.
        setOfflineBlocked(true);
        setError('Could not reach the sign-in service. Check your connection — or continue in Offline Demo Mode below.');
      } else {
        setError(result.error);
      }
    } else {
      // Persist the chosen role into the local session mirror (user metadata is
      // set server-side at signup); then log the critical auth event.
      demoLogin(displayName.trim() || email.trim(), role);
      await recordAudit({
        user: displayName.trim() || email.trim(),
        role,
        action: mode === 'signup' ? 'auth_signup' : 'auth_login',
        target: email.trim(),
      });
    }
    setLoading(false);
  };

  // Offline demo: enter the app with the selected role, no backend required.
  const handleOfflineDemo = async () => {
    const actor = displayName.trim() || email.trim() || 'Demo User';
    demoLogin(actor, role);
    await recordAudit({
      user: actor,
      role,
      action: 'auth_offline_demo',
      target: email.trim() || actor,
    });
    // Signing in locally: AuthProvider sees no session, so the app still shows
    // this screen. Force-entry via the demo session is handled by re-render —
    // navigate by reloading into the app shell with the local session.
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: 'var(--color-primary)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: 'var(--color-accent)' }} />
      </div>

      <div className="relative w-full max-w-md animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 animate-float"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <Sparkles size={32} style={{ color: 'var(--color-primary)' }} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight" style={{ color: 'var(--color-text)' }}>
            Leela
          </h1>
          <p className="text-sm mt-1 text-muted">Play the Past. Learn the Living.</p>
          <p className="text-xs mt-2 text-muted opacity-60">by Varahi's Heritage Arcade</p>
        </div>

        {/* Auth card */}
        <div className="surface p-8 ornament-border">
          {/* Mode toggle */}
          <div className="flex gap-1 p-1 rounded-xl mb-6" style={{ background: 'var(--color-surface-alt)' }}>
            <button
              onClick={() => setMode('signup')}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
              style={
                mode === 'signup'
                  ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                  : { color: 'var(--color-text-muted)' }
              }
            >
              Create Account
            </button>
            <button
              onClick={() => setMode('signin')}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
              style={
                mode === 'signin'
                  ? { background: 'var(--color-primary)', color: 'var(--color-bg)' }
                  : { color: 'var(--color-text-muted)' }
              }
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-display-name" className="block text-sm font-medium mb-1.5 text-muted">Display Name</label>
                  <div className="relative">
                    <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="What should Mitra call you?"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium mb-1.5 text-muted">Email</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium mb-1.5 text-muted">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Role selector */}
            <div role="radiogroup" aria-label="Choose your role">
              <span className="block text-sm font-medium mb-1.5 text-muted">I am joining as</span>
              <div className="grid grid-cols-3 gap-1.5">
                {ROLE_OPTIONS.map(({ value, label, icon: Icon }) => {
                  const selected = role === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setRole(value)}
                      className="flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl text-[11px] font-semibold transition-all min-w-0"
                      style={{
                        background: selected ? 'var(--color-primary)' : 'var(--color-surface-alt)',
                        border: `1.5px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        color: selected ? 'var(--color-bg)' : 'var(--color-text-muted)',
                      }}
                    >
                      <Icon size={15} className="flex-shrink-0" />
                      <span className="w-full text-center leading-tight truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg text-sm animate-fade-in"
                style={{ background: 'var(--color-accent-soft)', color: 'var(--color-error)' }}
              >
                <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
                <span className="min-w-0 flex-1">{error}</span>
                <button
                  type="button"
                  onClick={() => speak(error, language)}
                  aria-label="Read message aloud"
                  className="btn-ghost p-1 flex-shrink-0"
                >
                  <Volume2 size={15} />
                </button>
              </div>
            )}

            {offlineBlocked && (
              <button
                type="button"
                onClick={handleOfflineDemo}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold"
                style={{
                  background: 'var(--color-surface-alt)',
                  border: '1.5px dashed var(--color-primary)',
                  color: 'var(--color-primary)',
                }}
              >
                <WifiOff size={16} className="flex-shrink-0" />
                Continue in Offline Demo Mode ({ROLE_OPTIONS.find((r) => r.value === role)?.label})
              </button>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {mode === 'signup' ? 'Creating account...' : 'Signing in...'}
                </>
              ) : (
                mode === 'signup' ? 'Begin Your Journey' : 'Enter Leela'
              )}
            </button>
          </form>

          <p className="text-center text-xs mt-6 text-muted">
            {mode === 'signup'
              ? 'Mitra, your AI guide, is waiting to meet you.'
              : 'Welcome back to the world of Leela.'}
          </p>
        </div>
      </div>
    </div>
  );
}
