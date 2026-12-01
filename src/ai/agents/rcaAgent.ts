/**
 * Agent 2 + 3 — RCA and triage in one call.
 *
 * Both jobs were merged deliberately. `RcaVerdict.severity` and `.priority`
 * already existed and already rendered, so triage was a field-population problem
 * rather than a new agent. One call is cheaper, and it keeps the rating
 * consistent with the explanation that justified it: a separate triage pass can
 * rate a failure "critical" for a reason the RCA text never mentions.
 *
 * The reporter gates on `hasApiKey()` before calling, but this still resolves
 * rather than throws when the model is absent, so nothing can fail a test run.
 */

import { createAgent } from '../factory/agentFactory';
import { rcaVerdictSchema } from '../schemas';

export interface RcaVerdict {
  severity: string;
  priority: string;
  rootCause: string;
  fixes: string[];
}

export interface RcaInput {
  title: string;
  file: string;
  error: string;
  stack?: string;
}

/** Explicit "we could not judge", so a rating is never silently guessed. */
export const NOT_ASSESSED = 'Not assessed';

const SYSTEM = [
  'You are a senior test engineer triaging a failed Playwright test.',
  'Return ONLY one JSON object — no prose, no markdown fences.',
  'severity is one of critical|high|medium|low; priority is one of P0|P1|P2|P3.',
  'Name the actual failed assertion in rootCause, and give concrete fixes, not generalities.',
].join(' ');

const agent = createAgent<RcaVerdict, RcaInput>({
  name: 'rca',
  system: SYSTEM,
  buildPrompt: ({ title, file, error, stack }) =>
    [
      `Test: ${title}`,
      `Location: ${file}`,
      'Error:',
      error.slice(0, 1500),
      stack ? `\nStack (trimmed):\n${stack.slice(0, 1500)}` : '',
    ].join('\n'),
  schema: rcaVerdictSchema,
  temperature: 0,
});

function notAssessed(reason: string): RcaVerdict {
  return {
    severity: NOT_ASSESSED,
    priority: NOT_ASSESSED,
    rootCause: `Not assessed: ${reason}`,
    fixes: [],
  };
}

/** Analyse a failure. Always resolves; an unavailable model yields a "not assessed" verdict. */
export async function analyzeFailure(input: RcaInput): Promise<RcaVerdict> {
  const outcome = await agent(input);
  return outcome.status === 'ok' ? outcome.value : notAssessed(outcome.reason);
}
