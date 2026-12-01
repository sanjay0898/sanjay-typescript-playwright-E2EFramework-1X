/**
 * The result of an agent call.
 *
 * `ok`        — the reply parsed and validated against the agent's schema.
 * `unavailable` — no key, or the transport/provider failed. Nothing was produced.
 * `invalid`   — the model replied twice without satisfying the schema.
 *
 * An agent never throws and never returns unvalidated data: `ok` is the only
 * status that carries a value.
 */
export type AgentOutcome<T> =
  | { status: 'ok'; value: T }
  | { status: 'unavailable'; reason: string }
  | { status: 'invalid'; reason: string };
