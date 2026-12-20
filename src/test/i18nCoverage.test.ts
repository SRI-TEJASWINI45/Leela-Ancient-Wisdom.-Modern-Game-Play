import { describe, it, expect, beforeAll } from 'vitest';
import { getTranslation, translations, type Language } from '@/lib/i18n';

// R5.1: every locale covers the TranslationKey shape (empty string allowed —
// getTranslation falls back to English), and fallback never yields a raw key.
const REQUIRED_SCREENS: Array<keyof typeof translations.en> = [
  // AuthScreen
  'signIn', 'createAccount', 'roleLearner', 'roleTeacher', 'roleContentAdmin',
  'offlineDemoEnter', 'tooManyAttempts', 'audit403', 'auditInvalid',
  // Form labels
  'emailLabel', 'passwordLabel', 'displayNameLabel',
  // Navigation
  'games', 'profile', 'subjects', 'leagues', 'discover', 'signOut',
];

describe('i18n dictionary (R5.1)', () => {
  const locales = Object.keys(translations) as Language[];

  it('has en, te, and hi locales', () => {
    expect(locales).toContain('en');
    expect(locales).toContain('te');
    expect(locales).toContain('hi');
  });

  it('every locale defines the auth/nav/R4 keys', () => {
    for (const lang of locales) {
      for (const key of REQUIRED_SCREENS) {
        expect(translations[lang], `${lang}.${key}`).toHaveProperty(key);
      }
    }
  });

  it('never renders a raw key: missing/empty keys fall back to English', () => {
    // hi intentionally leaves some untranslated keys as '' → English fallback
    expect(getTranslation('hi', 'arjunasArchery')).toBe(translations.en.arjunasArchery);
    expect(getTranslation('hi', 'heroDescription')).toBe(translations.en.heroDescription);
    // Present keys resolve in the requested locale
    expect(getTranslation('hi', 'signIn')).toBe('साइन इन');
    expect(getTranslation('te', 'signIn')).not.toBe('signIn');
  });
});
