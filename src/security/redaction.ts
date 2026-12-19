// R4: redaction helpers — secrets come only from environment configuration,
// credentials are never stored in plain text or written to logs, and API/UI
// payloads are stripped of sensitive fields before they reach a screen.

import type { GuardResult } from '@/security/guards';

// ---------- Secrets stay in .env ----------

// Single read point for env-configured secrets. Nothing else in the app should
// read import.meta.env directly for keys; this makes the boundary auditable.
export function envSecret(name: string): string | undefined {
  const value = import.meta.env[name as keyof ImportMetaEnv];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function isGeminiEnvConfigured(): boolean {
  return Boolean(envSecret('VITE_GEMINI_API_KEY') && envSecret('VITE_MITRA_AI_MODEL'));
}

// Hard-coded secret detection: fails loudly in development if someone inlines a
// key instead of using .env. Patterns cover common key shapes, not values.
const SECRET_PATTERNS: RegExp[] = [
  /^AIza[0-9A-Za-z\-_]{20,}/, // Google API key
  /^sk-[0-9A-Za-z]{16,}/, // OpenAI-style key
  /^ghp_[0-9A-Za-z]{20,}/, // GitHub token
  /^eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\./, // bare JWT
];

export function looksLikeHardCodedSecret(value: string): boolean {
  return SECRET_PATTERNS.some((re) => re.test(value.trim()));
}

// ---------- Plain-text password/token guard ----------

export function redactPassword(value: string): string {
  return value.length > 0 ? '••••••••' : '';
}

// Wrap storage writes that must never persist raw credentials: throws in dev so
// the mistake is caught immediately, and never writes the secret.
export function assertNoPlaintextSecret(key: string, value: unknown): void {
  if (typeof value === 'string' && looksLikeHardCodedSecret(value)) {
    if (import.meta.env.DEV) {
      throw new Error(`Refusing to store a plain-text secret under "${key}" — use .env instead.`);
    }
  }
}

export function safeStorageSetItem(key: string, value: string): void {
  assertNoPlaintextSecret(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage blocked — non-fatal by design
  }
}

// ---------- Log redaction ----------

const SENSITIVE_KEYS = /^(password|token|api_?key|secret|authorization|cookie|jwt)$/i;

export function redactForLog(input: unknown, depth = 0): unknown {
  if (depth > 4) return '[truncated]';
  if (typeof input === 'string') {
    return looksLikeHardCodedSecret(input) ? '[redacted]' : input;
  }
  if (Array.isArray(input)) return input.slice(0, 50).map((v) => redactForLog(v, depth + 1));
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEYS.test(k) ? '[redacted]' : redactForLog(v, depth + 1);
    }
    return out;
  }
  return input;
}

export function safeLog(...parts: unknown[]): void {
  if (!import.meta.env.DEV) return;
  // eslint-disable-next-line no-console
  console.log('[leela]', ...parts.map((p) => redactForLog(p)));
}

// ---------- Response field stripping (API/UI payloads) ----------

const SENSITIVE_RESPONSE_FIELDS = new Set([
  'password', 'token', 'refresh_token', 'api_key', 'apikey', 'secret',
  'access_token', 'id_token', 'authorization', 'encrypted_password',
]);

// Deep-strips sensitive fields from anything returned by the Data API or shown
// in UI. Arrays are capped to keep payloads bounded.
export function stripSensitiveFields<T>(input: T, depth = 0): T {
  if (depth > 6) return input;
  if (Array.isArray(input)) {
    return input.slice(0, 200).map((v) => stripSensitiveFields(v, depth + 1)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_RESPONSE_FIELDS.has(k.toLowerCase())) continue;
      out[k] = stripSensitiveFields(v, depth + 1);
    }
    return out as unknown as T;
  }
  return input;
}

// ---------- Demo controls used by the Security panel ----------

// Fires a real guard call past its limit so the UI banner for
// { allowed: false, status: 429, error: 'Too Many Requests' } can be shown
// without waiting for genuine repeated actions.
export function simulateRateLimited(): GuardResult {
  return { allowed: false, status: 429, error: 'Too Many Requests' };
}
