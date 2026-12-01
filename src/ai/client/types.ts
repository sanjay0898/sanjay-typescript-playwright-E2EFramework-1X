/** Transport-level types shared by the provider dialects. No prompt or schema knowledge lives here. */

export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface LLMUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface LLMRequest {
  messages: ChatMessage[];
  temperature?: number;
  /** Overrides the client's default cap for this single call. */
  maxTokens?: number;
}

export interface LLMResponse {
  text: string;
  usage: LLMUsage;
  latencyMs: number;
  provider: string;
  model: string;
}

export type LLMErrorKind = 'config' | 'auth' | 'rate-limit' | 'http' | 'timeout' | 'network';

/** Every transport failure is one of these, so callers never branch on fetch internals. */
export class LLMError extends Error {
  readonly kind: LLMErrorKind;
  readonly status?: number;

  constructor(message: string, kind: LLMErrorKind, status?: number) {
    super(message);
    this.name = 'LLMError';
    this.kind = kind;
    this.status = status;
  }
}
