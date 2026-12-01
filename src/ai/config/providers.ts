/**
 * The single place that knows which LLM vendors exist and how to reach them.
 *
 * Five providers collapse to two wire dialects: `openai` (chat-completions,
 * used by OpenAI, DeepSeek, Groq and OpenRouter) and `anthropic` (messages).
 * Adding a sixth is a row in PROVIDERS, not a new HTTP module.
 *
 * Keys are read through @config/env rather than process.env so shell/CI vars win
 * and a missing key is a value, never a crash.
 */

import { envOr } from '../../config/env';
import { createLogger } from '../../utils/logger';

export type ProviderName = 'deepseek' | 'openai' | 'groq' | 'openrouter' | 'anthropic';
export type Dialect = 'openai' | 'anthropic';

export interface ProviderSpec {
  dialect: Dialect;
  baseUrl: string;
  /** Default model. Omitted when AI_MODEL is required for this provider. */
  model?: string;
  keyEnv: string;
}

export const PROVIDERS: Record<ProviderName, ProviderSpec> = {
  deepseek: {
    dialect: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-chat',
    keyEnv: 'DEEPSEEK_API_KEY',
  },
  openai: {
    dialect: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keyEnv: 'OPENAI_API_KEY',
  },
  groq: {
    dialect: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    keyEnv: 'GROQ_API_KEY',
  },
  openrouter: {
    dialect: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyEnv: 'OPENROUTER_API_KEY',
  },
  anthropic: {
    dialect: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    model: 'claude-3-5-haiku-latest',
    keyEnv: 'ANTHROPIC_API_KEY',
  },
};

/** The only key available in CI-less local runs today, so it is the fallback. */
export const DEFAULT_PROVIDER: ProviderName = 'deepseek';

export interface ResolvedProvider {
  name: ProviderName;
  dialect: Dialect;
  baseUrl: string;
  /** Empty string when neither the provider default nor AI_MODEL supplies one. */
  model: string;
  /** Empty string when no key is configured for the selected provider. */
  apiKey: string;
}

const log = createLogger('ai/providers');

function isProviderName(value: string): value is ProviderName {
  return Object.prototype.hasOwnProperty.call(PROVIDERS, value);
}

function intOr(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Provider, model, base URL and key for this run, all from env with sane fallbacks. */
export function resolveProvider(): ResolvedProvider {
  const requested = envOr('AI_PROVIDER', DEFAULT_PROVIDER).toLowerCase();
  let name: ProviderName = DEFAULT_PROVIDER;
  if (isProviderName(requested)) {
    name = requested;
  } else {
    log.warn(`Unknown AI_PROVIDER "${requested}" — falling back to ${DEFAULT_PROVIDER}.`);
  }

  const spec = PROVIDERS[name];
  return {
    name,
    dialect: spec.dialect,
    baseUrl: envOr('AI_BASE_URL', spec.baseUrl).replace(/\/+$/, ''),
    model: envOr('AI_MODEL', spec.model ?? ''),
    apiKey: envOr('AI_API_KEY', '') || envOr(spec.keyEnv, ''),
  };
}

/** Per-call budget: a timeout and a token cap, both overridable. */
export function resolveLimits(): { timeoutMs: number; maxTokens: number } {
  return {
    timeoutMs: intOr(envOr('AI_TIMEOUT_MS', ''), 30_000),
    maxTokens: intOr(envOr('AI_MAX_TOKENS', ''), 1024),
  };
}

/**
 * True when a key is configured for the selected provider. Every AI path is
 * gated on this, so an absent key is the default path, not an edge case.
 */
export function hasApiKey(): boolean {
  return resolveProvider().apiKey.length > 0;
}
