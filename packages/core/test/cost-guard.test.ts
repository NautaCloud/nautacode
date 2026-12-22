import { describe, expect } from "bun:test"
import { Permission } from "@opencode/core/permission"
import { CostGuard } from "@opencode/core/session/runner/cost-guard"
import { SessionSchema } from "@opencode/core/session/schema"
import type { Model } from "@opencode/schema/model"
import { Effect } from "effect"
import { it } from "./lib/effect"

// NC-025: an estimate of the next request's input cost, and a question before an expensive one.

const sessionID = SessionSchema.ID.make("ses_cost_guard")
const rate = (input: number, tier?: number): Model.Info["cost"][number] =>
  ({ ...(tier === undefined ? {} : { tier: { type: "context", size: tier } }), input, output: input * 4, cache: { read: input / 10, write: input } }) as never

describe("fromEnv", () => {
  it.effect("reads positive numbers and ignores everything else", () =>
    Effect.sync(() => {
      expect(CostGuard.fromEnv({})).toEqual({})
      expect(CostGuard.fromEnv({ NAUTACODE_CONFIRM_ABOVE_USD: "0.5", NAUTACODE_CONFIRM_ABOVE_TOKENS: "100000" })).toEqual({ usd: 0.5, tokens: 100000 })
      for (const bad of ["", "x", "0", "-2", "NaN", "Infinity"])
        expect(CostGuard.fromEnv({ NAUTACODE_CONFIRM_ABOVE_USD: bad, NAUTACODE_CONFIRM_ABOVE_TOKENS: bad })).toEqual({})
    }),
  )
})

describe("estimate", () => {
  it.effect("prices the input tokens at the catalog rate", () =>
    Effect.sync(() => {
      // $3 per million input tokens: 200,000 tokens cost $0.60.
      expect(CostGuard.estimate([rate(3)], 200_000)).toEqual({ tokens: 200_000, usd: 0.6 })
    }),
  )

  it.effect("uses the context tier that applies to the size", () =>
    Effect.sync(() => {
      const costs = [rate(3), rate(6, 200_000)]
      expect(CostGuard.estimate(costs, 100_000).usd).toBeCloseTo(0.3)
      expect(CostGuard.estimate(costs, 300_000).usd).toBeCloseTo(1.8)
    }),
  )

  it.effect("never invents a price: without a catalog rate there is no usd", () =>
    Effect.sync(() => {
      expect(CostGuard.estimate([], 50_000)).toEqual({ tokens: 50_000 })
    }),
  )

  it.effect("clamps nonsense token counts", () =>
    Effect.sync(() => {
      expect(CostGuard.estimate([rate(3)], Number.NaN)).toEqual({ tokens: 0, usd: 0 })
      expect(CostGuard.estimate([rate(3)], -5).tokens).toBe(0)
    }),
  )
})

describe("exceeds", () => {
  it.effect("compares against whichever threshold is set", () =>
    Effect.sync(() => {
      expect(CostGuard.exceeds({}, { tokens: 9e9, usd: 9e9 })).toBeUndefined()
      expect(CostGuard.exceeds({ usd: 0.5 }, { tokens: 1, usd: 0.5 })).toBe("usd")
      expect(CostGuard.exceeds({ usd: 0.5 }, { tokens: 1, usd: 0.49 })).toBeUndefined()
      expect(CostGuard.exceeds({ tokens: 1000 }, { tokens: 1000 })).toBe("tokens")
    }),
  )

  it.effect("does not apply a price threshold to an unknown price", () =>
    Effect.sync(() => {
      expect(CostGuard.exceeds({ usd: 0.01 }, { tokens: 9_000_000 })).toBeUndefined()
      // A token threshold still works without a price.
      expect(CostGuard.exceeds({ usd: 0.01, tokens: 1_000_000 }, { tokens: 9_000_000 })).toBe("tokens")
    }),
  )
})

describe("describe", () => {
  it.effect("says it is an estimate and shows an unknown price as unknown", () =>
    Effect.sync(() => {
      expect(CostGuard.describe({ tokens: 180_000, usd: 0.54 }, "acme/big")).toBe("about 180,000 input tokens ≈ $0.54 on acme/big, an estimate")
      expect(CostGuard.describe({ tokens: 5_000 }, "acme/big")).toBe("about 5,000 input tokens (price unknown) on acme/big, an estimate")
      expect(CostGuard.describe({ tokens: 1, usd: 0.0003 }, "m")).toContain("$0.0003")
    }),
  )
})

describe("confirm", () => {
  const asked: Array<Parameters<Permission.Interface["assert"]>[0]> = []
  const confirm = (reply: "allow" | "decline" | "block") =>
    CostGuard.confirm({
      assert: (input) => {
        asked.push(input)
        if (reply === "decline") return Effect.die(new Permission.DeclinedError())
        if (reply === "block")
          return Effect.fail(new Permission.BlockedError({ rules: [], permission: CostGuard.ACTION, resources: ["*"] }))
        return Effect.void
      },
    })
  const input = (overrides: Partial<CostGuard.Input> = {}): CostGuard.Input => ({
    sessionID,
    model: "acme/big",
    estimate: { tokens: 180_000, usd: 0.54 },
    threshold: { usd: 0.5 },
    ...overrides,
  })

  it.effect("does not ask under the threshold or without one", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input({ threshold: { usd: 5 } }))).toBeUndefined()
      expect(yield* confirm("allow")(input({ threshold: {} }))).toBeUndefined()
      expect(asked).toEqual([])
    }),
  )

  it.effect("asks over the threshold, showing the estimate, and a yes lets the request go", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input())).toBeUndefined()
      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({
        sessionID,
        action: CostGuard.ACTION,
        resources: ["about 180,000 input tokens ≈ $0.54 on acme/big, an estimate"],
        save: [],
        metadata: { tokens: 180_000, usd: 0.54, required: true },
      })
    }),
  )

  it.effect("a no ends the turn without sending, and says so", () =>
    Effect.gen(function* () {
      const error = yield* confirm("decline")(input())
      expect(error?.type).toBe(CostGuard.DECLINED_TYPE)
      expect(error?.message).toContain("Request not sent: you declined it.")
      expect(error?.message).toContain("an estimate")
    }),
  )

  it.effect("a rule that blocks the question also stops the request", () =>
    Effect.gen(function* () {
      const error = yield* confirm("block")(input())
      expect(error?.type).toBe(CostGuard.DECLINED_TYPE)
      expect(error?.message).toContain("Request not sent")
    }),
  )

  it.effect("a token threshold asks even when the price is unknown", () =>
    Effect.gen(function* () {
      asked.length = 0
      yield* confirm("allow")(input({ estimate: { tokens: 2_000_000 }, threshold: { tokens: 1_000_000, usd: 0.01 } }))
      expect(asked[0]?.resources[0]).toContain("(price unknown)")
    }),
  )
})
