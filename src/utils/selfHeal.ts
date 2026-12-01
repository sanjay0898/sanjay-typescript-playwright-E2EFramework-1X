/**
 * Self-heal — suggests replacement selectors for a dead one and verifies each
 * against the live page before offering it.
 *
 * It **never rewrites a spec**. A selector a model invented and nobody checked is
 * worse than the failure it replaces: it turns a test green while asserting on
 * the wrong element.
 *
 * Verification is the point. "Resolves to exactly one element" is not proof — a
 * heading matches uniquely too. Each candidate is therefore checked against the
 * action the caller intends (`requires`), and one that cannot take that action is
 * rejected with the reason rather than ranked lower.
 *
 * No key => every candidate list is empty and `unavailableReason` explains why.
 */

import type { Locator, Page, TestInfo } from '@playwright/test';
import { createAgent } from '../ai/factory/agentFactory';
import { healCandidatesSchema } from '../ai/schemas';

export type HealAction = 'click' | 'fill' | 'select' | 'check' | 'text';

export interface HealCandidate {
  selector: string;
  strategy: string;
  matchCount: number;
  visible: boolean;
  reasoning: string;
}

export interface HealRejection {
  selector: string;
  reason: string;
}

export interface HealReport {
  failedSelector: string;
  intent: string;
  verified: HealCandidate[];
  rejected: HealRejection[];
  unavailableReason?: string;
}

export interface HealRequest {
  failedSelector: string;
  /** What the element is for, e.g. "the email field on the login form". */
  intent: string;
  /** The action that will be performed, so an unusable match can be rejected. */
  requires?: HealAction;
}

interface ProposedCandidate {
  selector: string;
  strategy: string;
  reasoning: string;
}

/** Input types that look like fields but cannot be filled. */
const NON_FILLABLE = new Set([
  'checkbox',
  'radio',
  'submit',
  'button',
  'reset',
  'file',
  'image',
  'hidden',
]);

const SYSTEM = [
  'You propose replacement CSS selectors for a Playwright locator that no longer matches.',
  'Return ONLY one JSON object — no prose, no markdown fences.',
  'Shape: { "candidates": [{ "selector": string, "strategy":',
  '"role"|"label"|"placeholder"|"text"|"testid"|"css", "reasoning": string }] }.',
  'Give 1 to 5 candidates, each as a Playwright-compatible CSS selector. Do not explain outside the JSON.',
].join(' ');

const agent = createAgent<{ candidates: ProposedCandidate[] }, HealRequest>({
  name: 'self-heal',
  system: SYSTEM,
  buildPrompt: ({ failedSelector, intent, requires }) =>
    [
      `The locator "${failedSelector}" matched nothing.`,
      `Target element: ${intent}.`,
      requires ? `It will be used to: ${requires}.` : '',
      'Propose alternative selectors that would find the same element.',
    ]
      .filter(Boolean)
      .join('\n'),
  schema: healCandidatesSchema,
  temperature: 0,
});

type Verification =
  { ok: true; matchCount: number; visible: boolean } | { ok: false; reason: string };

/**
 * Decide whether a candidate is actually usable for the intended action, not
 * merely unique.
 */
async function verify(locator: Locator, requires?: HealAction): Promise<Verification> {
  const matchCount = await locator.count();
  if (matchCount !== 1) {
    return { ok: false, reason: `matched ${matchCount} elements (needs exactly 1)` };
  }

  const visible = await locator.isVisible();
  if (!visible) {
    return { ok: false, reason: 'matched but is not visible' };
  }

  if (!requires) {
    return { ok: true, matchCount, visible };
  }

  const shape = await locator.evaluate((el) => ({
    tag: el.tagName.toLowerCase(),
    type: (el.getAttribute('type') ?? '').toLowerCase(),
  }));

  switch (requires) {
    case 'fill': {
      const isField =
        shape.tag === 'textarea' || (shape.tag === 'input' && !NON_FILLABLE.has(shape.type));
      if (!isField) {
        return { ok: false, reason: `element is <${shape.tag}> and cannot be filled` };
      }
      if (!(await locator.isEditable())) {
        return { ok: false, reason: 'element is not editable' };
      }
      return { ok: true, matchCount, visible };
    }
    case 'select':
      return shape.tag === 'select'
        ? { ok: true, matchCount, visible }
        : { ok: false, reason: `element is <${shape.tag}>, not a <select>` };
    case 'check':
      return shape.tag === 'input' && (shape.type === 'checkbox' || shape.type === 'radio')
        ? { ok: true, matchCount, visible }
        : {
            ok: false,
            reason: `element is <${shape.tag}${shape.type ? ` type="${shape.type}"` : ''}>, not a checkbox or radio`,
          };
    case 'click':
      return (await locator.isEnabled())
        ? { ok: true, matchCount, visible }
        : { ok: false, reason: 'element is not enabled' };
    case 'text':
      return { ok: true, matchCount, visible };
  }
}

/** Suggest and verify replacement selectors. Suggestions only — nothing is rewritten. */
export async function healLocator(page: Page, request: HealRequest): Promise<HealReport> {
  const report: HealReport = {
    failedSelector: request.failedSelector,
    intent: request.intent,
    verified: [],
    rejected: [],
  };

  const outcome = await agent(request);
  if (outcome.status !== 'ok') {
    report.unavailableReason = outcome.reason;
    return report;
  }

  for (const candidate of outcome.value.candidates) {
    const verdict = await verify(page.locator(candidate.selector), request.requires);
    if (verdict.ok) {
      report.verified.push({
        selector: candidate.selector,
        strategy: candidate.strategy,
        matchCount: verdict.matchCount,
        visible: verdict.visible,
        reasoning: candidate.reasoning,
      });
    } else {
      report.rejected.push({ selector: candidate.selector, reason: verdict.reason });
    }
  }

  return report;
}

/** Attach a report so the existing **Self-Heal** tab renders it. */
export async function attachHealReport(testInfo: TestInfo, report: HealReport): Promise<void> {
  await testInfo.attach('self-heal', {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
}
