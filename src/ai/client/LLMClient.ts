/**
 * LLMClient — transport for the two provider dialects.
 *
 * It knows how to build a request, send it with a timeout, retry transient
 * failures, and normalise the reply into `{ text, usage, latencyMs }`. It knows
 * nothing about prompts or output schemas; that is the factory's job.
 *
 * Retries here are transport-level (429 / 5xx / network). The factory owns the
 * separate, single retry for malformed JSON.
 */

import {
  resolveLimits,
  resolveProvider,
  type Dialect,
  type ProviderName,
} from '../config/providers';
import { LLMError, type LLMRequest, type LLMResponse, type LLMUsage } from './types';
import { createLogger } from '../../utils/logger';

const log = createLogger('ai/client');

const MAX_TRANSPORT_ATTEMPTS = 3;

export interface LLMClientConfig {
  provider: ProviderName;
  dialect: Dialect;
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
  maxTokens: number;
}

interface BuiltRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function emptyUsage(): LLMUsage {
  return { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
}

export class LLMClient {
  private readonly config: LLMClientConfig;

  constructor(config: LLMClientConfig) {
    this.config = config;
  }

  /** Build a client for the provider selected by env. */
  static fromEnv(): LLMClient {
    const provider = resolveProvider();
    const limits = resolveLimits();
    return new LLMClient({
      provider: provider.name,
      dialect: provider.dialect,
      baseUrl: provider.baseUrl,
      model: provider.model,
      apiKey: provider.apiKey,
      timeoutMs: limits.timeoutMs,
      maxTokens: limits.maxTokens,
    });
  }

  get provider(): ProviderName {
    return this.config.provider;
  }

  get model(): string {
    return this.config.model;
  }

  async complete(request: LLMRequest): Promise<LLMResponse> {
    if (!this.config.apiKey) {
      throw new LLMError(`No API key configured for provider "${this.config.provider}".`, 'config');
    }
    if (!this.config.model) {
      throw new LLMError(
        `No model configured for provider "${this.config.provider}". Set AI_MODEL.`,
        'config'
      );
    }

    const built = this.buildRequest(request);
    const started = Date.now();

    let lastError: LLMError | undefined;
    for (let attempt = 1; attempt <= MAX_TRANSPORT_ATTEMPTS; attempt++) {
      try {
        const data = await this.send(built);
        return this.readResponse(data, Date.now() - started);
      } catch (error) {
        lastError = this.asLLMError(error);
        if (!this.isTransient(lastError) || attempt === MAX_TRANSPORT_ATTEMPTS) {
          throw lastError;
        }
        log.warn(
          `${this.config.provider}: attempt ${attempt} failed (${lastError.kind}) — retrying.`
        );
        await this.backoff(attempt);
      }
    }

    throw lastError ?? new LLMError('LLM request failed.', 'network');
  }

  private buildRequest(request: LLMRequest): BuiltRequest {
    const maxTokens = request.maxTokens ?? this.config.maxTokens;
    const temperature = request.temperature ?? 0;

    if (this.config.dialect === 'anthropic') {
      const system = request.messages
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .join('\n\n');
      const messages = request.messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role, content: m.content }));
      return {
        url: `${this.config.baseUrl}/v1/messages`,
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: { model: this.config.model, max_tokens: maxTokens, temperature, system, messages },
      };
    }

    return {
      url: `${this.config.baseUrl}/chat/completions`,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.config.apiKey}`,
      },
      body: {
        model: this.config.model,
        max_tokens: maxTokens,
        temperature,
        messages: request.messages,
      },
    };
  }

  private async send(built: BuiltRequest): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const response = await fetch(built.url, {
        method: 'POST',
        headers: built.headers,
        body: JSON.stringify(built.body),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new LLMError(
          `HTTP ${response.status} from ${this.config.provider}.`,
          this.kindForStatus(response.status),
          response.status
        );
      }
      return (await response.json()) as unknown;
    } finally {
      clearTimeout(timer);
    }
  }

  private readResponse(data: unknown, latencyMs: number): LLMResponse {
    const base = { latencyMs, provider: this.config.provider, model: this.config.model };

    if (this.config.dialect === 'anthropic') {
      const content = (data as { content?: { type?: string; text?: string }[] }).content;
      const text = (content ?? [])
        .map((block) => block.text ?? '')
        .join('')
        .trim();
      const usage = (data as { usage?: { input_tokens?: number; output_tokens?: number } }).usage;
      const promptTokens = usage?.input_tokens ?? 0;
      const completionTokens = usage?.output_tokens ?? 0;
      return {
        ...base,
        text,
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens },
      };
    }

    const typed = data as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const text = (typed.choices?.[0]?.message?.content ?? '').trim();
    const usage = typed.usage;
    if (!usage) {
      return { ...base, text, usage: emptyUsage() };
    }
    return {
      ...base,
      text,
      usage: {
        promptTokens: usage.prompt_tokens ?? 0,
        completionTokens: usage.completion_tokens ?? 0,
        totalTokens: usage.total_tokens ?? 0,
      },
    };
  }

  private kindForStatus(status: number): LLMError['kind'] {
    if (status === 401 || status === 403) return 'auth';
    if (status === 429) return 'rate-limit';
    return 'http';
  }

  private isTransient(error: LLMError): boolean {
    if (error.kind === 'rate-limit' || error.kind === 'network' || error.kind === 'timeout') {
      return true;
    }
    return error.kind === 'http' && (error.status ?? 0) >= 500;
  }

  private asLLMError(error: unknown): LLMError {
    if (error instanceof LLMError) return error;
    if (error instanceof Error && error.name === 'AbortError') {
      return new LLMError(
        `Request to ${this.config.provider} timed out after ${this.config.timeoutMs}ms.`,
        'timeout'
      );
    }
    return new LLMError(
      `Network error calling ${this.config.provider}: ${(error as Error).message}`,
      'network'
    );
  }

  private async backoff(attempt: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)));
  }
}
