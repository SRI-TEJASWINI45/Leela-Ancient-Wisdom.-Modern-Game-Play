import { useState } from 'react';
import { UserCheck, Languages, ClipboardList, Gamepad2, TrendingUp, Volume2, X, HelpCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { speak, isSpeechSupported } from '@/lib/speech';

const LS_KEY = 'leela-onboarding-done';

const STEPS = [
  {
    icon: UserCheck,
    text: 'Choose your role (Learner, Teacher, or Content Admin) and sign in — or continue in Offline Demo Mode.',
  },
  {
    icon: Languages,
    text: 'Switch language anytime with the EN / తె / हि button in the top bar. Telugu and Hindi voices read text aloud.',
  },
  {
    icon: ClipboardList,
    text: 'Take the 10-question Pre-Test for a topic to set your starting score.',
  },
  {
    icon: Gamepad2,
    text: 'Play the three micro-games from one content card: timed Quiz Race, Match-the-Pairs, and Timeline Ordering.',
  },
  {
    icon: TrendingUp,
    text: 'Finish with the Post-Test to see your learning gain, and check progress on your Profile.',
  },
];

export function isOnboardingDone(): boolean {
  try {
    return localStorage.getItem(LS_KEY) === '1';
  } catch {
    return true; // storage blocked — never nag
  }
}

export function markOnboardingDone(): void {
  try {
    localStorage.setItem(LS_KEY, '1');
  } catch {
    // storage blocked — modal just shows every session
  }
}

// First-run onboarding: 5 concise steps, replayable from Profile (judges can
// trigger it anytime via "Replay Onboarding").
export default function OnboardingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { language } = useLanguage();
  const [step, setStep] = useState(0);

  if (!open) return null;

  const isLast = step === STEPS.length - 1;
  const Current = STEPS[step].icon;

  const finish = () => {
    markOnboardingDone();
    setStep(0);
    onClose();
  };

  const readStep = () => speak(STEPS[step].text, language);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome tour"
    >
      <div className="surface p-6 w-full max-w-md ornament-border animate-fade-in-up">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}
          >
            <Current size={18} style={{ color: 'var(--color-primary)' }} />
          </span>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted flex-1 min-w-0">
            Step {step + 1} of {STEPS.length}
          </p>
          <button onClick={readStep} aria-label="Read this step aloud" className="btn-ghost p-2 -m-0.5 flex-shrink-0">
            <Volume2 size={15} />
          </button>
          <button onClick={finish} aria-label="Skip tour" className="btn-ghost p-2 -m-0.5 flex-shrink-0">
            <X size={16} />
          </button>
        </div>

        <p className="text-sm leading-relaxed my-4 min-h-[3.5rem]" style={{ color: 'var(--color-text)' }}>
          {STEPS[step].text}
        </p>

        {!isSpeechSupported() && (
          <p className="text-[10px] text-muted mb-2">
            Read-aloud is not available on this device — steps are shown as text.
          </p>
        )}

        {/* Progress dots */}
        <div className="flex gap-1.5 justify-center mb-4">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className="rounded-full transition-all"
              style={{
                width: i === step ? 18 : 6,
                height: 6,
                background: i === step ? 'var(--color-primary)' : 'var(--color-border)',
              }}
            />
          ))}
        </div>

        <div className="flex gap-2">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="btn-ghost flex-1 justify-center text-sm">
              Back
            </button>
          )}
          <button
            onClick={() => (isLast ? finish() : setStep(step + 1))}
            className="btn-primary flex-1 justify-center text-sm"
          >
            {isLast ? 'Got it' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Replay trigger for Profile / Help area.
export function ReplayOnboardingButton({ onReplay }: { onReplay: () => void }) {
  return (
    <button onClick={onReplay} aria-label="Replay the welcome tour" className="btn-ghost w-full justify-center text-xs mt-3">
      <HelpCircle size={13} /> Replay Onboarding
    </button>
  );
}
