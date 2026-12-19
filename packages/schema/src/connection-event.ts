export * as ConnectionEvent from "./connection-event.js"

import { Schema } from "effect"
import { Event } from "./event.js"

/**
 * What NautaCode has observed about reaching a model provider:
 * - `healthy`: recent requests reached the provider.
 * - `degraded`: a request failed to connect or timed out; the next one may succeed.
 * - `disconnected`: several consecutive requests could not reach the provider.
 * - `recovering`: a request reached the provider after a disconnection; one more confirms recovery.
 *
 * It is inferred from real request outcomes, never from background polling. A provider that answers with an
 * authentication, quota, rate-limit or model error is reachable, so those never produce `degraded` or `disconnected`.
 */
export const State = Schema.Literals(["healthy", "degraded", "disconnected", "recovering"])
export type State = typeof State.Type

// Emitted when the observed connection to a model provider changes state, so clients can show it without polling.
export const StateChanged = Event.ephemeral({
  type: "connection.state.changed",
  schema: {
    provider: Schema.String,
    state: State,
    previous: State,
    /** Connectivity failures in a row that led to this state; zero once the provider has answered. */
    consecutiveFailures: Schema.Int,
  },
})

export const Definitions = Event.inventory(StateChanged)
