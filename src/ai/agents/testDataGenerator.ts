/**
 * Agent 1 — test data generator.
 *
 * Produces a realistic booking payload for a spec instead of Faker's random
 * values, validates it against `create-booking.schema.json`, and (via
 * `attachAiData`) lands it in the report's existing **AI Data** tab with no
 * reporter changes: the tab reads an `ai-data` attachment of `application/json`.
 *
 * With no key the outcome is `unavailable` and nothing is attached, so the suite
 * stays green offline.
 */

import type { TestInfo } from '@playwright/test';
import bookingSchema from '../../testdata/schemas/create-booking.schema.json';
import { createAgent } from '../factory/agentFactory';
import type { AgentOutcome } from '../factory/outcome';

export interface BookingPayload {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds: string;
}

const SYSTEM = [
  'You generate test data as strict JSON for an automated API test suite.',
  'Return ONLY one JSON object matching the requested shape — no prose, no markdown fences.',
  'Use realistic names, a plausible total price, ISO dates (YYYY-MM-DD) with checkout after',
  'checkin, and keep every string within the schema length limits. The additionalneeds',
  'string must be 60 characters or fewer.',
].join(' ');

const agent = createAgent<BookingPayload, { intent: string; today: string }>({
  name: 'test-data-generator',
  system: SYSTEM,
  buildPrompt: ({ intent, today }) =>
    [
      'Generate one booking payload.',
      `Intent: ${intent}.`,
      `Today is ${today}; choose dates in the future.`,
      'Shape: { "firstname": string, "lastname": string, "totalprice": integer,',
      '  "depositpaid": boolean, "bookingdates": { "checkin": "YYYY-MM-DD",',
      '  "checkout": "YYYY-MM-DD" }, "additionalneeds": string (<= 60 chars) }',
    ].join('\n'),
  schema: bookingSchema,
  temperature: 0,
});

/** Generate a validated booking payload, or a typed outcome if the model is unavailable. */
export function generateBooking(
  intent = 'a two-night weekend stay, two guests'
): Promise<AgentOutcome<BookingPayload>> {
  return agent({ intent, today: new Date().toISOString().slice(0, 10) });
}

/**
 * Attach generated data so the existing **AI Data** tab renders it. The tab
 * keys off the attachment name `ai-data` and the JSON content type.
 */
export async function attachAiData(testInfo: TestInfo, data: unknown): Promise<void> {
  await testInfo.attach('ai-data', {
    body: JSON.stringify(data, null, 2),
    contentType: 'application/json',
  });
}
