import { describe, expect } from "bun:test"
import { TransferEvent } from "@opencode/schema/transfer-event"
import { Transfer } from "@opencode/util/transfer"
import { Effect, Layer } from "effect"
import { Bus } from "../src/bus"
import { TransferReporter } from "../src/transfer-reporter"
import { testEffect } from "./lib/effect"

// NC-012: the reporter only listens to the counter, batches by session and publishes `transfer.updated`.

const it = testEffect(Layer.empty)

const harness = () => {
  const meter = Transfer.make()
  const events: Array<{ type: string; data: Record<string, unknown> }> = []
  const bus = Bus.Service.of({
    publish: (definition: { readonly type: string }, data: Record<string, unknown>) =>
      Effect.sync(() => {
        events.push({ type: definition.type, data })
      }),
  } as unknown as Bus.Interface)
  return { meter, events, layer: TransferReporter.layer(meter).pipe(Layer.provide(Layer.succeed(Bus.Service, bus))) }
}

describe("TransferReporter", () => {
  it.effect("publishes the totals of a session that moved bytes, once, however many changes it saw", () => {
    const { meter, events, layer } = harness()
    return Effect.gen(function* () {
      const reporter = yield* TransferReporter.Service
      meter.add({ host: "api.example", session: "ses_a" }, { requests: 1, sent: 100 })
      meter.add({ host: "api.example", session: "ses_a" }, { received: 40 })
      meter.add({ host: "api.example", session: "ses_a" }, { received: 60 })
      yield* reporter.flush
      expect(events.filter((event) => event.data.sessionID === "ses_a")).toEqual([
        {
          type: TransferEvent.Updated.type,
          data: { sessionID: "ses_a", requests: 1, sent: 100, received: 100, unmeasured: 0, redacted: 0 },
        },
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect("includes which kinds of secret were hidden, by name, only when some were", () => {
    const { meter, events, layer } = harness()
    return Effect.gen(function* () {
      const reporter = yield* TransferReporter.Service
      meter.addKinds("ses_a", { jwt: 1, "aws-access-key": 2 })
      meter.addKinds("ses_a", { jwt: 1 })
      meter.add({ host: "h", session: "ses_a" }, { requests: 1, redacted: 4 })
      meter.add({ host: "h", session: "ses_b" }, { requests: 1 })
      yield* reporter.flush
      const byID = new Map(events.map((event) => [event.data.sessionID, event.data]))
      expect(byID.get("ses_a")).toMatchObject({ redacted: 4, redactedKinds: { jwt: 2, "aws-access-key": 2 } })
      expect(byID.get("ses_b")).not.toHaveProperty("redactedKinds")
    }).pipe(Effect.provide(layer))
  })

  it.effect("keeps sessions apart and ignores traffic that has no session", () => {
    const { meter, events, layer } = harness()
    return Effect.gen(function* () {
      const reporter = yield* TransferReporter.Service
      meter.add({ host: "h", session: "ses_a" }, { received: 1 })
      meter.add({ host: "h", session: "ses_b" }, { received: 2 })
      meter.add({ host: "h" }, { received: 3 })
      yield* reporter.flush
      const mine = events.filter((event) => event.type === TransferEvent.Updated.type)
      expect(mine.map((event) => [event.data.sessionID, event.data.received]).sort()).toEqual([
        ["ses_a", 1],
        ["ses_b", 2],
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect("publishes nothing when nothing changed since the last publication", () => {
    const { meter, events, layer } = harness()
    return Effect.gen(function* () {
      const reporter = yield* TransferReporter.Service
      meter.add({ host: "h", session: "ses_a" }, { received: 1 })
      yield* reporter.flush
      const before = events.length
      yield* reporter.flush
      expect(events.length).toBe(before)
    }).pipe(Effect.provide(layer))
  })

  it.effect("a counter reset between flushes publishes nothing for the cleared session", () => {
    const { meter, events, layer } = harness()
    return Effect.gen(function* () {
      const reporter = yield* TransferReporter.Service
      meter.add({ host: "h", session: "ses_a" }, { received: 1 })
      meter.reset()
      yield* reporter.flush
      expect(events.filter((event) => event.type === TransferEvent.Updated.type)).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
