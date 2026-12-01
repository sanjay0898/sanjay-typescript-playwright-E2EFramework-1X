/**
 * Agent 5 — the factory proof.
 *
 * There is no transport code here, no retry logic, no JSON parsing and no
 * validation: the whole agent is a prompt and a schema handed to `createAgent`.
 * If a sixth agent ever needs a bespoke module, this file would be the shape it
 * should have avoided.
 */

import { createAgent } from '../factory/agentFactory';
import { releaseReadinessSchema } from '../schemas';

export interface ReleaseReadiness {
  ready: boolean;
  blockers: string[];
  notes: string;
}

export interface ReleaseInput {
  passed: number;
  failed: number;
  flaky: number;
}

const SYSTEM = [
  'You judge whether a test run is ready to release.',
  'Return ONLY one JSON object — no prose, no markdown fences.',
  'Shape: { "ready": boolean, "blockers": string[], "notes": string }.',
  'Any failure is a blocker; flakiness is a warning, not a blocker. Keep notes under 400 characters.',
].join(' ');

export const assessRelease = createAgent<ReleaseReadiness, ReleaseInput>({
  name: 'release-readiness',
  system: SYSTEM,
  buildPrompt: ({ passed, failed, flaky }) =>
    `Run totals — passed: ${passed}, failed: ${failed}, flaky: ${flaky}.`,
  schema: releaseReadinessSchema,
  temperature: 0,
});
