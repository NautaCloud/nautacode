export * as TransferReporter from "./transfer-reporter.js"

import { TransferEvent } from "@opencode/schema/transfer-event"
import { makeGlobalNode } from "@opencode/util/effect/app-node"
import { Transfer } from "@opencode/util/transfer"
import { Context, Duration, Effect, Layer } from "effect"
import { Bus } from "./bus.js"

// Turns the process's transfer counter into `transfer.updated` events (NC-012). It only listens: the counter already
// runs on the requests that happen, so this adds no network traffic. Updates for a session are batched to one a second.

export const INTERVAL = Duration.seconds(1)

export interface Interface {
  /** Publishes now every session that changed since the last publication. Mostly for tests. */
  readonly flush: Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/TransferReporter") {}

export const layer = (meter: Transfer.Meter = Transfer.meter) =>
  Layer.effect(
    Service,
    Effect.gen(function* () {
      const bus = yield* Bus.Service
      const dirty = new Set<string>()
      const unsubscribe = meter.subscribe((key) => {
        if (key.session !== undefined) dirty.add(key.session)
      })
      yield* Effect.addFinalizer(() => Effect.sync(unsubscribe))

      const flush = Effect.suspend(() => {
        const sessions = [...dirty]
        dirty.clear()
        const totals = meter.bySession()
        const kinds = meter.kindsBySession()
        return Effect.forEach(
          sessions,
          (sessionID) => {
            const value = totals.get(sessionID)
            return value === undefined
              ? Effect.void
              : bus.publish(TransferEvent.Updated, {
                  sessionID,
                  requests: value.requests,
                  sent: value.sent,
                  received: value.received,
                  unmeasured: value.unmeasured,
                  redacted: value.redacted,
                  ...(kinds.get(sessionID) === undefined ? {} : { redactedKinds: kinds.get(sessionID)! }),
                })
          },
          { discard: true },
        )
      })

      yield* flush.pipe(Effect.andThen(Effect.sleep(INTERVAL)), Effect.forever, Effect.forkScoped)
      return Service.of({ flush })
    }),
  )

export const node = makeGlobalNode({ service: Service, layer: layer(), deps: [Bus.node] })
