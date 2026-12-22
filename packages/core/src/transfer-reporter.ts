export * as TransferReporter from "./transfer-reporter.js"

import { TransferEvent } from "@opencode/schema/transfer-event"
import { makeGlobalNode } from "@opencode/util/effect/app-node"
import { Transfer } from "@opencode/util/transfer"
import { Global } from "@opencode/util/global"
import { Context, Duration, Effect, Layer } from "effect"
import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { Bus } from "./bus.js"

// Turns the process's transfer counter into `transfer.updated` events (NC-012). It only listens: the counter already
// runs on the requests that happen, so this adds no network traffic. Updates for a session are batched to one a second.

export const INTERVAL = Duration.seconds(1)

export interface Interface {
  /** Publishes now every session that changed since the last publication. Mostly for tests. */
  readonly flush: Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/TransferReporter") {}

/** Most sessions kept in the saved file; the least recently changed ones are dropped first. */
const KEEP = 500

type Saved = { readonly sessions: Record<string, Transfer.Totals>; readonly kinds: Record<string, Record<string, number>> }

const load = (file: string) =>
  Effect.promise(async (): Promise<Saved | undefined> => {
    try {
      const parsed = JSON.parse(await readFile(file, "utf8")) as Partial<Saved>
      if (typeof parsed.sessions !== "object" || parsed.sessions === null) return undefined
      return { sessions: parsed.sessions, kinds: typeof parsed.kinds === "object" && parsed.kinds !== null ? parsed.kinds : {} }
    } catch {
      // No file yet, or one that cannot be read: start from zero. The meter is the client's own measurement, not a ledger.
      return undefined
    }
  })

/** Written next to the state, through a temporary file, so a cut leaves the old copy or the new one, never half of it. */
const save = (file: string, saved: Saved) =>
  Effect.promise(async () => {
    try {
      await mkdir(path.dirname(file), { recursive: true })
      const temporary = `${file}.${process.pid}.tmp`
      await writeFile(temporary, JSON.stringify(saved))
      await rename(temporary, file)
    } catch {
      // Losing the saved copy only means the next run starts counting from zero; it must not stop a request.
    }
  })

export const layer = (meter: Transfer.Meter = Transfer.meter, file?: string) =>
  Layer.effect(
    Service,
    Effect.gen(function* () {
      const bus = yield* Bus.Service
      const dirty = new Set<string>()
      if (file !== undefined) {
        const previous = yield* load(file)
        if (previous !== undefined) meter.restore(previous.sessions, previous.kinds)
      }
      const order: string[] = []
      const unsubscribe = meter.subscribe((key) => {
        if (key.session === undefined) return
        dirty.add(key.session)
        const at = order.indexOf(key.session)
        if (at !== -1) order.splice(at, 1)
        order.push(key.session)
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
        ).pipe(
          Effect.andThen(() => {
            if (file === undefined || sessions.length === 0) return Effect.void
            const keep = order.slice(-KEEP)
            const all = meter.bySession()
            const allKinds = meter.kindsBySession()
            return save(file, {
              sessions: Object.fromEntries(keep.flatMap((id) => (all.has(id) ? [[id, all.get(id)!]] : []))),
              kinds: Object.fromEntries(keep.flatMap((id) => (allKinds.has(id) ? [[id, allKinds.get(id)!]] : []))),
            })
          }),
        )
      })

      yield* flush.pipe(Effect.andThen(Effect.sleep(INTERVAL)), Effect.forever, Effect.forkScoped)
      return Service.of({ flush })
    }),
  )

export const node = makeGlobalNode({
  service: Service,
  layer: Layer.unwrap(
    Effect.gen(function* () {
      const global = yield* Global.Service
      return layer(Transfer.meter, path.join(global.state, "transfer.json"))
    }),
  ),
  deps: [Bus.node, Global.node],
})
