/**
 * createAgent — turns a prompt plus an output schema into a callable agent.
 *
 * The factory owns every concern that would otherwise be re-written per agent:
 * the key gate, JSON extraction, schema validation, the single retry that feeds
 * the validation error back to the model, and the observability line.
 *
 * Adding the sixth agent is configuration, not new transport code.
 */

import { SchemaValidator } from '../../utils/SchemaValidator';
import { createLogger } from '../../utils/logger';
import { hasApiKey } from '../config/providers';
import { LLMClient } from '../client/LLMClient';
import { LLMError, type ChatMessage } from '../client/types';
import type { AgentOutcome } from './outcome';

export interface AgentSpec<TIn> {
  name: string;
  system: string;
  buildPrompt: (input: TIn) => string;
  /** Ajv schema the parsed reply must satisfy. */
  schema: object;
  temperature?: number;
}

type ParseResult = { valid: true; value: unknown } | { valid: false; error: string };

/**
 * Models routinely wrap JSON in a markdown fence even when told not to. Stripping
 * one fence is cheaper than spending the retry on it.
 */
function extractJson(text: string): unknown {
  const stripped = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  return JSON.parse(stripped);
}

function parseAndValidate(text: string, schema: object): ParseResult {
  let json: unknown;
  try {
    json = extractJson(text);
  } catch (error) {
    return { valid: false, error: `not valid JSON (${(error as Error).message})` };
  }
  const { valid, errors } = SchemaValidator.validate(schema, json);
  return valid ? { valid: true, value: json } : { valid: false, error: errors.join('; ') };
}

export function createAgent<TOut, TIn = void>(
  spec: AgentSpec<TIn>
): (input: TIn) => Promise<AgentOutcome<TOut>> {
  const log = createLogger(`ai/agent:${spec.name}`);
  let client: LLMClient | undefined;

  const describe = (outcome: string, latencyMs: number, tokens: number): void => {
    log.info(
      `${spec.name} provider=${client?.provider ?? 'n/a'} model=${client?.model ?? 'n/a'} ` +
        `outcome=${outcome} latency=${latencyMs}ms tokens=${tokens}`
    );
  };

  return async (input: TIn): Promise<AgentOutcome<TOut>> => {
    if (!hasApiKey()) {
      return { status: 'unavailable', reason: 'No LLM API key configured.' };
    }

    try {
      client ??= LLMClient.fromEnv();

      const messages: ChatMessage[] = [
        { role: 'system', content: spec.system },
        { role: 'user', content: spec.buildPrompt(input) },
      ];

      const first = await client.complete({ messages, temperature: spec.temperature });
      const firstParse = parseAndValidate(first.text, spec.schema);
      if (firstParse.valid) {
        describe('ok', first.latencyMs, first.usage.totalTokens);
        return { status: 'ok', value: firstParse.value as TOut };
      }

      log.warn(
        `${spec.name}: reply rejected (${firstParse.error}) — retrying once with the error.`
      );
      const retryMessages: ChatMessage[] = [
        ...messages,
        { role: 'assistant', content: first.text },
        {
          role: 'user',
          content:
            `That reply was rejected: ${firstParse.error}. ` +
            'Reply again with ONLY one valid JSON object that satisfies the schema. ' +
            'No prose, no markdown fences.',
        },
      ];

      const second = await client.complete({
        messages: retryMessages,
        temperature: spec.temperature,
      });
      const secondParse = parseAndValidate(second.text, spec.schema);
      if (secondParse.valid) {
        describe('ok-after-retry', second.latencyMs, second.usage.totalTokens);
        return { status: 'ok', value: secondParse.value as TOut };
      }

      describe('invalid', second.latencyMs, second.usage.totalTokens);
      log.warn(`${spec.name}: replied without satisfying the schema twice — giving up.`);
      return { status: 'invalid', reason: secondParse.error };
    } catch (error) {
      const llmError = error instanceof LLMError ? error : undefined;
      const reason = (error as Error).message;
      describe('unavailable', 0, 0);
      log.warn(`${spec.name}: LLM call failed (${llmError?.kind ?? 'error'}) — ${reason}`);
      return { status: 'unavailable', reason };
    }
  };
}
