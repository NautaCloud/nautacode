import { describe, expect } from "bun:test"
import { Permission } from "@opencode/core/permission"
import { HoldGuard } from "@opencode/core/session/runner/hold-guard"
import { SessionSchema } from "@opencode/core/session/schema"
import { Effect } from "effect"
import { it } from "./lib/effect"

// NC-008: an optional pause after a long outage, before the pending request is sent.

const sessionID = SessionSchema.ID.make("ses_hold_guard")
const MIN = 60_000

describe("fromEnv", () => {
  it.effect("is off unless a positive number of minutes is given", () =>
    Effect.sync(() => {
      expect(HoldGuard.fromEnv({})).toBeUndefined()
      expect(HoldGuard.fromEnv({ NAUTACODE_HOLD_AFTER_MINUTES: "10" })).toBe(10 * MIN)
      expect(HoldGuard.fromEnv({ NAUTACODE_HOLD_AFTER_MINUTES: "0.5" })).toBe(30_000)
      for (const bad of ["", " ", "x", "0", "-3", "NaN", "Infinity"])
        expect(HoldGuard.fromEnv({ NAUTACODE_HOLD_AFTER_MINUTES: bad })).toBeUndefined()
    }),
  )
})

describe("confirm", () => {
  const asked: Array<Parameters<Permission.Interface["assert"]>[0]> = []
  const confirm = (reply: "allow" | "decline" | "block") =>
    HoldGuard.confirm({
      assert: (input) => {
        asked.push(input)
        if (reply === "decline") return Effect.die(new Permission.DeclinedError())
        if (reply === "block")
          return Effect.fail(new Permission.BlockedError({ rules: [], permission: HoldGuard.ACTION, resources: ["*"] }))
        return Effect.void
      },
    })
  const input = (overrides: Partial<HoldGuard.Input> = {}): HoldGuard.Input => ({
    sessionID,
    provider: "acme",
    outageMs: 12 * MIN,
    thresholdMs: 5 * MIN,
    alreadyConfirmed: false,
    ...overrides,
  })

  it.effect("asks nothing when it is off, there is no outage, the outage is short or it was already answered", () =>
    Effect.gen(function* () {
      asked.length = 0
      for (const overrides of [{ thresholdMs: undefined }, { outageMs: undefined }, { outageMs: 4 * MIN }, { alreadyConfirmed: true }])
        expect(yield* confirm("allow")(input(overrides))).toEqual({ status: "continue", asked: false })
      expect(asked).toEqual([])
    }),
  )

  it.effect("asks after a long outage, says how long and why, and cannot be answered by automatic acceptance", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input())).toEqual({ status: "continue", asked: true })
      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({ sessionID, action: "resume_after_outage", save: [], metadata: { provider: "acme", outageMinutes: 12, required: true } })
      expect(asked[0]?.resources[0]).toContain("12 minutes")
      expect(asked[0]?.resources[0]).toContain("files may have changed")
    }),
  )

  it.effect("a no, or a rule that blocks it, keeps the request from being sent", () =>
    Effect.gen(function* () {
      const no = yield* confirm("decline")(input())
      expect(no.status).toBe("declined")
      if (no.status === "declined") {
        expect(no.error.type).toBe("request.declined")
        expect(no.error.message).toContain("you declined it")
      }
      expect((yield* confirm("block")(input())).status).toBe("declined")
    }),
  )
})
