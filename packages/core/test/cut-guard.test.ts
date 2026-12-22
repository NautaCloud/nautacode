import { describe, expect } from "bun:test"
import { Permission } from "@opencode/core/permission"
import { CutGuard } from "@opencode/core/session/runner/cut-guard"
import { SessionSchema } from "@opencode/core/session/schema"
import { Effect } from "effect"
import { it } from "./lib/effect"

// NC-007: an optional choice between retrying a cut answer and keeping what arrived.

const sessionID = SessionSchema.ID.make("ses_cut_guard")

describe("enabled", () => {
  it.effect("is off unless asked for", () =>
    Effect.sync(() => {
      expect(CutGuard.enabled({})).toBe(false)
      expect(CutGuard.enabled({ NAUTACODE_ASK_ON_CUT: "0" })).toBe(false)
      for (const on of ["1", "true", "YES", " on "]) expect(CutGuard.enabled({ NAUTACODE_ASK_ON_CUT: on })).toBe(true)
    }),
  )
})

describe("confirm", () => {
  const asked: Array<Parameters<Permission.Interface["assert"]>[0]> = []
  const confirm = (reply: "allow" | "decline" | "block") =>
    CutGuard.confirm({
      assert: (input) => {
        asked.push(input)
        if (reply === "decline") return Effect.die(new Permission.DeclinedError())
        if (reply === "block")
          return Effect.fail(new Permission.BlockedError({ rules: [], permission: CutGuard.ACTION, resources: ["*"] }))
        return Effect.void
      },
    })

  it.effect("yes retries; no or a blocking rule keeps what arrived", () =>
    Effect.gen(function* () {
      asked.length = 0
      expect(yield* confirm("allow")({ sessionID })).toBe(true)
      expect(yield* confirm("decline")({ sessionID })).toBe(false)
      expect(yield* confirm("block")({ sessionID })).toBe(false)
      expect(asked[0]).toMatchObject({ sessionID, action: "retry_after_cut", save: [], metadata: { required: true } })
      expect(asked[0]?.resources[0]).toContain("starts the answer again")
      expect(asked[0]?.resources[0]).toContain("charge again")
    }),
  )
})
