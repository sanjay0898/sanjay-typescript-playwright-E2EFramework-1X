/**
 * Ajv schemas for every agent's output.
 *
 * These are deliberately strict (`additionalProperties: false`): a reply that
 * carries fields nobody asked for is a rejected reply the factory retries, not a
 * value passed downstream. The flip side is that strict schemas cause retries in
 * practice — the appendix of the brief records the model adding fields and the
 * retry cleaning it up.
 */

/** Agent 2 + 3: root cause, fixes, and the triage rating in one call. */
export const rcaVerdictSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['severity', 'priority', 'rootCause', 'fixes'],
  properties: {
    severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
    priority: { type: 'string', enum: ['P0', 'P1', 'P2', 'P3'] },
    rootCause: { type: 'string', minLength: 1, maxLength: 600 },
    fixes: {
      type: 'array',
      minItems: 1,
      maxItems: 5,
      items: { type: 'string', minLength: 1, maxLength: 300 },
    },
  },
} as const;

/** Agent 4: the optional one-line flaky summary. Counts are computed in TS. */
export const flakySummarySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['summary'],
  properties: {
    summary: { type: 'string', minLength: 1, maxLength: 400 },
  },
} as const;

/** Agent 5: the config-only agent that proves the factory. */
export const releaseReadinessSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['ready', 'blockers', 'notes'],
  properties: {
    ready: { type: 'boolean' },
    blockers: { type: 'array', maxItems: 10, items: { type: 'string', minLength: 1 } },
    notes: { type: 'string', maxLength: 400 },
  },
} as const;

/** Self-heal: candidate selectors to verify against the live page before trusting them. */
export const healCandidatesSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      minItems: 1,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['selector', 'strategy', 'reasoning'],
        properties: {
          selector: { type: 'string', minLength: 1, maxLength: 200 },
          strategy: {
            type: 'string',
            enum: ['role', 'label', 'placeholder', 'text', 'testid', 'css'],
          },
          reasoning: { type: 'string', minLength: 1, maxLength: 300 },
        },
      },
    },
  },
} as const;
