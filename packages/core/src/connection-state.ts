export * as ConnectionState from "./connection-state.js"

import type { AIError } from "@opencode/ai/effect"
import { ConnectionEvent } from "@opencode/schema/connection-event"
import { makeGlobalNode } from "@opencode/util/effect/app-node"
import { Clock, Context, Effect, Layer } from "effect"
import { Bus } from "./bus.js"
import { ModelRetry } from "./model-retry.js"

export type State = ConnectionEvent.State

/** What one finished request tells us about the connection. */
export type Outcome =
  /** The provider answered, successfully or with an error of its own (authentication, quota, rate limit, model). */
  | "reached"
  /** The host could not be reached or did not answer in time. */
  | "unreachable"

export type Snapshot = {
  readonly state: State
  readonly consecutiveFailures: number
  readonly consecutiveReached: number
}

export type Config = {
  /** Connectivity failures in a row before the state becomes `disconnected`. */
  readonly disconnectedAfter: number
  /** Answers in a row, while `recovering`, before the state becomes `healthy` again. */
  readonly healthyAfter: number
}

export const defaults: Config = { disconnectedAfter: 3, healthyAfter: 2 }

export const initial: Snapshot = { state: "healthy", consecutiveFailures: 0, consecutiveReached: 0 }

/**
 * Whether a failed model call says the connection is the problem. Only a failure to connect or a timeout does.
 * A certificate failure reached the host, and every other reason (authentication, quota, rate limit, bad request,
 * model or provider errors) is an answer from the provider, so none of them may be reported as a network failure.
 */
export const classify = (error: AIError): Outcome => {
  const reason = error.reason
  if (reason._tag === "Timeout") return "unreachable"
  if (reason._tag === "Network") return ModelRetry.isCertificateFailure(reason) ? "reached" : "unreachable"
  return "reached"
}

/** The pure transition. Same inputs, same output; no clock and no I/O. */
export const step = (snapshot: Snapshot, outcome: Outcome, config: Config = defaults): Snapshot => {
  if (outcome === "unreachable") {
    const consecutiveFailures = snapshot.consecutiveFailures + 1
    // A failure right after a recovery proves the link is still down: skip `degraded`.
    const state: State =
      consecutiveFailures >= config.disconnectedAfter || snapshot.state === "recovering" || snapshot.state === "disconnected"
        ? "disconnected"
        : "degraded"
    return { state, consecutiveFailures, consecutiveReached: 0 }
  }
  const consecutiveReached = snapshot.consecutiveReached + 1
  switch (snapshot.state) {
    case "healthy":
    case "degraded":
      return { state: "healthy", consecutiveFailures: 0, consecutiveReached }
    case "disconnected":
      return config.healthyAfter <= 1
        ? { state: "healthy", consecutiveFailures: 0, consecutiveReached }
        : { state: "recovering", consecutiveFailures: 0, consecutiveReached }
    case "recovering":
      return consecutiveReached >= config.healthyAfter
        ? { state: "healthy", consecutiveFailures: 0, consecutiveReached }
        : { state: "recovering", consecutiveFailures: 0, consecutiveReached }
  }
}

export interface Interface {
  /** Records the outcome of one request to `provider`. Publishes `connection.state.changed` only when the state changes. */
  readonly observe: (provider: string, outcome: Outcome) => Effect.Effect<void>
  /** Records a failed model call; a no-op for failures that are not about the connection. */
  readonly observeFailure: (provider: string, error: AIError) => Effect.Effect<void>
  readonly get: (provider: string) => Effect.Effect<Snapshot>
  /**
   * When `provider` became disconnected (epoch milliseconds, which identifies the outage) and how long ago that was, or
   * undefined when it is not disconnected. Only what this process saw.
   */
  readonly outage: (provider: string) => Effect.Effect<{ readonly startedAt: number; readonly elapsedMs: number } | undefined>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/ConnectionState") {}

export const layer = (config: Config = defaults) =>
  Layer.effect(
    Service,
    Effect.gen(function* () {
      const bus = yield* Bus.Service
      const snapshots = new Map<string, Snapshot>()
      const outageStart = new Map<string, number>()

      const observe = (provider: string, outcome: Outcome) =>
        Effect.gen(function* () {
          const previous = snapshots.get(provider) ?? initial
          const next = step(previous, outcome, config)
          snapshots.set(provider, next)
          // The outage starts when the state becomes disconnected and ends only once the provider is healthy again.
          if (next.state === "disconnected" && !outageStart.has(provider)) outageStart.set(provider, yield* Clock.currentTimeMillis)
          if (next.state === "healthy") outageStart.delete(provider)
          if (next.state === previous.state) return
          yield* bus.publish(ConnectionEvent.StateChanged, {
            provider,
            state: next.state,
            previous: previous.state,
            consecutiveFailures: next.consecutiveFailures,
          })
        })

      return Service.of({
        observe,
        observeFailure: (provider, error) => observe(provider, classify(error)),
        get: (provider) => Effect.sync(() => snapshots.get(provider) ?? initial),
        outage: (provider) =>
          Effect.gen(function* () {
            const started = outageStart.get(provider)
            return started === undefined ? undefined : { startedAt: started, elapsedMs: (yield* Clock.currentTimeMillis) - started }
          }),
      })
    }),
  )

export const node = makeGlobalNode({ service: Service, layer: layer(), deps: [Bus.node] })
