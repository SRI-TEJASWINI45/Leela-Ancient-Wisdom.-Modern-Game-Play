import type { Language } from '@/lib/i18n';

const VOICE_BY_LANG: Record<Language, string> = {
  en: 'en-IN', // Indian English preferred; en-US voices match the fallback below
  te: 'te-IN',
  hi: 'hi-IN',
};

function voiceTag(lang: Language): string {
  return VOICE_BY_LANG[lang] ?? 'en-US';
}

export function speak(text: string, lang: Language = 'en') {
  if (!isSpeechSupported() || !text) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const tag = voiceTag(lang);
  utterance.lang = tag;
  utterance.rate = 0.9;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  // Try an exact voice match, then any voice sharing the base language
  // (e.g. en-US when no en-IN voice is installed); else the browser default.
  const base = tag.split('-')[0];
  const voices = window.speechSynthesis.getVoices();
  const matchingVoice =
    voices.find((v) => v.lang === tag) ||
    voices.find((v) => v.lang.startsWith(base));
  if (matchingVoice) {
    utterance.voice = matchingVoice;
  }

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
// Preload voices (some browsers need this)
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}
