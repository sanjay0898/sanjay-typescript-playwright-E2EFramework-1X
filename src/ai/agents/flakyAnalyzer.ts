/**
 * Agent 4 — flaky analysis.
 *
 * The deterministic build-to-build diff is the load-bearing part and stays in
 * TypeScript: it decides which tests changed status, and the counts it produces
 * never depend on a model. Only the optional one-line `summary` comes from the
 * LLM, filling the slot `FlakyResult.summary` already had.
 *
 * The reporter calls `analyzeFlaky(prev, curr, hasApiKey())`, so the diff still
 * runs with no key — the model is used only when `useLlm` is true and there is
 * something to explain.
 */

import { createAgent } from '../factory/agentFactory';
import { flakySummarySchema } from '../schemas';

/** Per-test statuses for one build, as snapshotted by the reporter. */
export interface BuildSummary {
  runId: string;
  tests: Record<string, string>;
}

export interface FlakyResult {
  counts: { flaky: number; failing: number; total: number };
  flaky: string[];
  summary?: string;
}

const FAILING = new Set(['failed', 'timedOut']);

const SYSTEM = [
  'You summarise a flaky-test diff for a Playwright report.',
  'Return ONLY one JSON object: { "summary": string }, no prose, no markdown fences.',
  'Name the flaky tests and say which status they moved between. Keep it under 400 characters.',
].join(' ');

const agent = createAgent<
  { summary: string },
  { flaky: string[]; prev: BuildSummary; curr: BuildSummary }
>({
  name: 'flaky-summary',
  system: SYSTEM,
  buildPrompt: ({ flaky, prev, curr }) =>
    [
      `Builds compared: ${prev.runId} -> ${curr.runId}`,
      'Tests that changed status:',
      ...flaky.map((name) => `- ${name}: ${prev.tests[name]} -> ${curr.tests[name]}`),
    ].join('\n'),
  schema: flakySummarySchema,
  temperature: 0,
});

/**
 * Diff two builds and, when asked, add an LLM summary of the flaky tests.
 * Counts are computed here and are unaffected by whether the model answered.
 */
export async function analyzeFlaky(
  prev: BuildSummary,
  curr: BuildSummary,
  useLlm: boolean
): Promise<FlakyResult> {
  const flaky = Object.keys(curr.tests).filter(
    (name) => name in prev.tests && prev.tests[name] !== curr.tests[name]
  );
  const failing = Object.values(curr.tests).filter((status) => FAILING.has(status)).length;
  const result: FlakyResult = {
    counts: { flaky: flaky.length, failing, total: Object.keys(curr.tests).length },
    flaky,
  };

  if (!useLlm || flaky.length === 0) {
    return result;
  }

  const outcome = await agent({ flaky, prev, curr });
  if (outcome.status === 'ok') {
    result.summary = outcome.value.summary;
  }
  return result;
}
