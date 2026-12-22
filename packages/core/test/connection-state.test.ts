import { describe, expect } from "bun:test"
import { AIError } from "@opencode/ai/effect"
import { ConnectionEvent } from "@opencode/schema/connection-event"
import { Duration, Effect, Layer } from "effect"
import { TestClock } from "effect/testing"
import { Bus } from "../src/bus"
import { ConnectionState } from "../src/connection-state"
import { testEffect } from "./lib/effect"

// NC-005: the connection state follows real request outcomes. These tests use plain values for the pure transition
// and a recording Bus for the service, so no timers, no network and no paid calls are involved.

const it = testEffect(Layer.empty)

const network = (code?: string, message = "network failure") =>
  new AIError({ reason: new AIError.Network({ message, transport: "http", operation: "request", ...(code ? { code } : {}) }) })

const reasons = {
  timeout: new AIError({ reason: new AIError.Timeout({ message: "timed out", operation: "request" }) }),
  unreachable: network("ENOTFOUND"),
  reset: network("ECONNRESET"),
  authentication: new AIError({ reason: new AIError.Authentication({ message: "bad key" }) }),
  rateLimit: new AIError({ reason: new AIError.RateLimit({ message: "slow down" }) }),
  quota: new AIError({ reason: new AIError.QuotaExceeded({ message: "no credits" }) }),
  provider: new AIError({ reason: new AIError.Provider({ message: "overloaded", problem: "internal" }) }),
  invalid: new AIError({ reason: new AIError.InvalidRequest({ message: "bad request" }) }),
  certificate: network("DEPTH_ZERO_SELF_SIGNED_CERT", "self signed certificate"),
}

describe("classify", () => {
  it.effect("only a failure to connect or a timeout is a connection problem", () =>
    Effect.sync(() => {
      expect(ConnectionState.classify(reasons.timeout)).toBe("unreachable")
      expect(ConnectionState.classify(reasons.unreachable)).toBe("unreachable")
      expect(ConnectionState.classify(reasons.reset)).toBe("unreachable")
    }),
  )

  it.effect("authentication, quota, rate limit, provider and request errors are answers, not network failures", () =>
    Effect.sync(() => {
      for (const error of [reasons.authentication, reasons.rateLimit, reasons.quota, reasons.provider, reasons.invalid])
        expect(ConnectionState.classify(error)).toBe("reached")
    }),
  )

  it.effect("a certificate failure reached the host, so it is not reported as a network failure", () =>
    Effect.sync(() => expect(ConnectionState.classify(reasons.certificate)).toBe("reached")),
  )
})

describe("step", () => {
  const run = (...outcomes: ConnectionState.Outcome[]) =>
    outcomes.reduce((snapshot, outcome) => ConnectionState.step(snapshot, outcome), ConnectionState.initial)

  it.effect("starts healthy and stays healthy while the provider answers", () =>
    Effect.sync(() => expect(run("reached", "reached", "reached").state).toBe("healthy")),
  )

  it.effect("one failure degrades, three in a row disconnect", () =>
    Effect.sync(() => {
      expect(run("unreachable").state).toBe("degraded")
      expect(run("unreachable", "unreachable").state).toBe("degraded")
      expect(run("unreachable", "unreachable", "unreachable").state).toBe("disconnected")
      expect(run("unreachable", "unreachable", "unreachable").consecutiveFailures).toBe(3)
    }),
  )

  it.effect("an answer in between resets the failure streak", () =>
    Effect.sync(() => {
      const state = run("unreachable", "unreachable", "reached", "unreachable", "unreachable")
      expect(state.state).toBe("degraded")
      expect(state.consecutiveFailures).toBe(2)
    }),
  )

  it.effect("a degraded connection is healthy again after one answer", () =>
    Effect.sync(() => expect(run("unreachable", "reached").state).toBe("healthy")),
  )

  it.effect("a disconnected connection recovers through `recovering`, needing two answers", () =>
    Effect.sync(() => {
      const down = run("unreachable", "unreachable", "unreachable")
      const first = ConnectionState.step(down, "reached")
      expect(first.state).toBe("recovering")
      expect(ConnectionState.step(first, "reached").state).toBe("healthy")
    }),
  )

  it.effect("a failure while recovering disconnects again at once", () =>
    Effect.sync(() => {
      const recovering = run("unreachable", "unreachable", "unreachable", "reached")
      expect(recovering.state).toBe("recovering")
      expect(ConnectionState.step(recovering, "unreachable").state).toBe("disconnected")
    }),
  )

  it.effect("thresholds are configurable", () =>
    Effect.sync(() => {
      const config = { disconnectedAfter: 1, healthyAfter: 1 }
      const down = ConnectionState.step(ConnectionState.initial, "unreachable", config)
      expect(down.state).toBe("disconnected")
      expect(ConnectionState.step(down, "reached", config).state).toBe("healthy")
    }),
  )

  it.effect("does not mutate its input", () =>
    Effect.sync(() => {
      const before = { ...ConnectionState.initial }
      ConnectionState.step(ConnectionState.initial, "unreachable")
      expect(ConnectionState.initial).toEqual(before)
    }),
  )
})

const harness = () => {
  const events: Array<{ type: string; data: Record<string, unknown> }> = []
  const bus = Bus.Service.of({
    publish: (definition: { readonly type: string }, data: Record<string, unknown>) =>
      Effect.sync(() => {
        events.push({ type: definition.type, data })
      }),
  } as unknown as Bus.Interface)
  return { events, layer: ConnectionState.layer().pipe(Layer.provide(Layer.succeed(Bus.Service, bus))) }
}

describe("service", () => {
  it.effect("publishes one event per state change and tracks providers separately", () => {
    const { events, layer } = harness()
    return Effect.gen(function* () {
      const connection = yield* ConnectionState.Service
      yield* connection.observeFailure("alpha", reasons.unreachable)
      yield* connection.observeFailure("alpha", reasons.timeout)
      yield* connection.observeFailure("alpha", reasons.reset)
      yield* connection.observeFailure("alpha", reasons.reset)
      yield* connection.observe("beta", "reached")

      expect(events.map((event) => [event.type, event.data.provider, event.data.state, event.data.previous])).toEqual([
        [ConnectionEvent.StateChanged.type, "alpha", "degraded", "healthy"],
        [ConnectionEvent.StateChanged.type, "alpha", "disconnected", "degraded"],
      ])
      expect((yield* connection.get("alpha")).state).toBe("disconnected")
      expect((yield* connection.get("beta")).state).toBe("healthy")
      expect((yield* connection.get("never-seen")).state).toBe("healthy")
    }).pipe(Effect.provide(layer))
  })

  it.effect("provider errors never change the state or publish anything", () => {
    const { events, layer } = harness()
    return Effect.gen(function* () {
      const connection = yield* ConnectionState.Service
      for (const error of [reasons.authentication, reasons.rateLimit, reasons.quota, reasons.provider])
        yield* connection.observeFailure("alpha", error)
      expect(events).toEqual([])
      expect((yield* connection.get("alpha")).state).toBe("healthy")
    }).pipe(Effect.provide(layer))
  })

  it.effect("reports recovery after a disconnection", () => {
    const { events, layer } = harness()
    return Effect.gen(function* () {
      const connection = yield* ConnectionState.Service
      for (let i = 0; i < 3; i++) yield* connection.observeFailure("alpha", reasons.unreachable)
      yield* connection.observe("alpha", "reached")
      yield* connection.observe("alpha", "reached")
      expect(events.map((event) => event.data.state)).toEqual(["degraded", "disconnected", "recovering", "healthy"])
    }).pipe(Effect.provide(layer))
  })

  it.effect("measures an outage from the moment the provider became disconnected until it is healthy again", () => {
    const { layer } = harness()
    return Effect.gen(function* () {
      const connection = yield* ConnectionState.Service
      expect(yield* connection.outage("alpha")).toBeUndefined()
      yield* connection.observeFailure("alpha", reasons.unreachable)
      yield* connection.observeFailure("alpha", reasons.unreachable)
      // Degraded is not an outage yet.
      expect(yield* connection.outage("alpha")).toBeUndefined()
      yield* TestClock.adjust(Duration.minutes(1))
      yield* connection.observeFailure("alpha", reasons.unreachable)
      const started = yield* connection.outage("alpha")
      expect(started?.elapsedMs).toBe(0)
      yield* TestClock.adjust(Duration.minutes(7))
      yield* connection.observeFailure("alpha", reasons.unreachable)
      const later = yield* connection.outage("alpha")
      // Same outage: the start does not move while it goes on, and the elapsed time grows.
      expect(later).toEqual({ startedAt: started!.startedAt, elapsedMs: 7 * 60_000 })
      // Still an outage while recovering, until a second answer confirms it.
      yield* connection.observe("alpha", "reached")
      expect((yield* connection.outage("alpha"))?.startedAt).toBe(started!.startedAt)
      yield* connection.observe("alpha", "reached")
      expect(yield* connection.outage("alpha")).toBeUndefined()
    }).pipe(Effect.provide(layer))
  })
})
