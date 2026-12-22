import { describe, expect } from "bun:test"
import { Permission } from "@opencode/core/permission"
import { DataGuard } from "@opencode/core/session/runner/data-guard"
import { SessionSchema } from "@opencode/core/session/schema"
import { Transfer } from "@opencode/util/transfer"
import { Effect } from "effect"
import { it } from "./lib/effect"

// NC-024: a question before the next model request once a session has moved a set amount of data.

const sessionID = SessionSchema.ID.make("ses_data_guard")
const MB = 1024 * 1024

describe("fromEnv", () => {
  it.effect("reads megabytes and ignores everything else", () =>
    Effect.sync(() => {
      expect(DataGuard.fromEnv({})).toBeUndefined()
      expect(DataGuard.fromEnv({ NAUTACODE_DATA_PAUSE_MB: "50" })).toBe(50 * MB)
      expect(DataGuard.fromEnv({ NAUTACODE_DATA_PAUSE_MB: "0.5" })).toBe(0.5 * MB)
      for (const bad of ["", " ", "x", "0", "-1", "NaN", "Infinity"])
        expect(DataGuard.fromEnv({ NAUTACODE_DATA_PAUSE_MB: bad })).toBeUndefined()
    }),
  )
})

describe("usedBy", () => {
  it.effect("adds what a session sent and received, and is zero for an unknown session", () =>
    Effect.sync(() => {
      const meter = Transfer.make()
      meter.add({ host: "a", session: "s1" }, { sent: 100, received: 50 })
      meter.add({ host: "b", session: "s2" }, { sent: 999 })
      expect(DataGuard.usedBy("s1", meter)).toBe(150)
      expect(DataGuard.usedBy("nobody", meter)).toBe(0)
    }),
  )
})

describe("confirm", () => {
  const asked: Array<Parameters<Permission.Interface["assert"]>[0]> = []
  const confirm = (reply: "allow" | "decline" | "block") =>
    DataGuard.confirm({
      assert: (input) => {
        asked.push(input)
        if (reply === "decline") return Effect.die(new Permission.DeclinedError())
        if (reply === "block")
          return Effect.fail(new Permission.BlockedError({ rules: [], permission: DataGuard.ACTION, resources: ["*"] }))
        return Effect.void
      },
    })
  const input = (overrides: Partial<DataGuard.Input> = {}): DataGuard.Input => ({
    sessionID,
    used: 12 * MB,
    threshold: 10 * MB,
    confirmed: 0,
    ...overrides,
  })

  it.effect("does not ask without a threshold or under it", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input({ threshold: undefined }))).toEqual({ status: "continue", confirmed: 0 })
      expect(yield* confirm("allow")(input({ used: 9 * MB }))).toEqual({ status: "continue", confirmed: 0 })
      expect(asked).toEqual([])
    }),
  )

  it.effect("asks at the first crossing, says whose count it is, and a yes records the level", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input())).toEqual({ status: "continue", confirmed: 1 })
      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({
        sessionID,
        action: "data_threshold",
        save: [],
        // Automatic acceptance (`--auto`, the TUI auto-accept mode) skips requests unless they are marked required.
        metadata: { required: true },
      })
      expect(asked[0]?.resources[0]).toContain("12 MB")
      expect(asked[0]?.resources[0]).toContain("not your carrier's")
    }),
  )

  it.effect("does not ask again until another full threshold has moved", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")(input({ used: 19 * MB, confirmed: 1 }))).toEqual({ status: "continue", confirmed: 1 })
      expect(asked).toEqual([])
      expect(yield* confirm("allow")(input({ used: 21 * MB, confirmed: 1 }))).toEqual({ status: "continue", confirmed: 2 })
      expect(asked).toHaveLength(1)
    }),
  )

  it.effect("a no ends the turn without a request, and the question saves no rule", () =>
    Effect.gen(function* () {
      const result = yield* confirm("decline")(input())
      expect(result.status).toBe("declined")
      if (result.status === "declined") {
        expect(result.error.type).toBe("request.declined")
        expect(result.error.message).toContain("Request not sent")
        expect(result.error.message).toContain("you declined it")
      }
    }),
  )

  it.effect("a rule that blocks the question also stops the request, with the reason", () =>
    Effect.gen(function* () {
      const result = yield* confirm("block")(input())
      expect(result.status).toBe("declined")
    }),
  )
})
