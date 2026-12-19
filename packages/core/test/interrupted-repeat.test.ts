import { describe, expect } from "bun:test"
import { Permission } from "@opencode/core/permission"
import { InterruptedRepeat } from "@opencode/core/session/runner/interrupted-repeat"
import { SessionSchema } from "@opencode/core/session/schema"
import { Tool } from "@opencode/schema/tool"
import { Effect } from "effect"
import { it } from "./lib/effect"

// NC-010: after a restart, an identical call to one that was running must be confirmed before it runs again.

const sessionID = SessionSchema.ID.make("ses_interrupted_repeat")
const other = SessionSchema.ID.make("ses_other")

type Asked = Parameters<Permission.Interface["assert"]>[0]

const harness = (reply: "allow" | "decline" | "block" = "allow") => {
  const asked: Asked[] = []
  const guard = InterruptedRepeat.make({
    assert: (input) => {
      asked.push(input)
      // Declining is a defect in Permission.assert, which the runner settles as a declined call.
      if (reply === "decline") return Effect.die(new Permission.DeclinedError())
      if (reply === "block")
        return Effect.fail(new Permission.BlockedError({ rules: [], permission: InterruptedRepeat.ACTION, resources: ["*"] }))
      return Effect.void
    },
  })
  const call = (name: string, input: unknown, id = "call-2", session = sessionID) => ({
    sessionID: session,
    messageID: "msg_1",
    call: { id, name, input },
  })
  return { asked, guard, call }
}

describe("interrupted call repeat guard", () => {
  it.effect("an identical call after an interruption asks for confirmation first", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      guard.remember(sessionID, "shell", { command: "deploy --prod" })
      yield* guard.confirm(call("shell", { command: "deploy --prod" }))
      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({
        sessionID,
        action: InterruptedRepeat.ACTION,
        resources: ["shell"],
        save: [],
        source: { type: "tool", messageID: "msg_1", id: "call-2" },
      })
    }),
  )

  it.effect("the question cannot become a standing rule", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      guard.remember(sessionID, "shell", { command: "x" })
      yield* guard.confirm(call("shell", { command: "x" }))
      expect(asked[0]?.save).toEqual([])
    }),
  )

  it.effect("a different call, other tool or other session does not ask", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      guard.remember(sessionID, "shell", { command: "deploy --prod" })
      yield* guard.confirm(call("shell", { command: "deploy --staging" }))
      yield* guard.confirm(call("edit", { command: "deploy --prod" }))
      yield* guard.confirm(call("shell", { command: "deploy --prod" }, "call-3", other))
      expect(asked).toEqual([])
    }),
  )

  it.effect("key order in the input does not matter, nested or not", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      guard.remember(sessionID, "shell", { command: "ls", options: { b: 2, a: [1, { y: 1, x: 2 }] } })
      yield* guard.confirm(call("shell", { options: { a: [1, { x: 2, y: 1 }], b: 2 }, command: "ls" }))
      expect(asked).toHaveLength(1)
    }),
  )

  it.effect("tools that only read never ask", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      for (const name of InterruptedRepeat.READ_ONLY_TOOLS) {
        guard.remember(sessionID, name, { path: "/a" })
        yield* guard.confirm(call(name, { path: "/a" }))
      }
      expect(asked).toEqual([])
    }),
  )

  it.effect("a confirmed call asks once; the next identical call is a new decision", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      guard.remember(sessionID, "shell", { command: "x" })
      yield* guard.confirm(call("shell", { command: "x" }))
      yield* guard.confirm(call("shell", { command: "x" }, "call-3"))
      expect(asked).toHaveLength(1)
    }),
  )

  it.effect("declining ends the call as a declined call and keeps asking next time", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness("decline")
      guard.remember(sessionID, "shell", { command: "x" })
      const declined = (id: string) =>
        Effect.exit(guard.confirm(call("shell", { command: "x" }, id))).pipe(
          Effect.map((exit) => exit._tag === "Failure" && exit.cause.reasons.some((reason) => reason._tag === "Die" && reason.defect instanceof Permission.DeclinedError)),
        )
      expect(yield* declined("call-2")).toBe(true)
      expect(yield* declined("call-3")).toBe(true)
      expect(asked).toHaveLength(2)
    }),
  )

  it.effect("any other permission failure ends the call as a failed tool call with its message", () =>
    Effect.gen(function* () {
      const { guard, call } = harness("block")
      guard.remember(sessionID, "shell", { command: "x" })
      const error = yield* Effect.flip(guard.confirm(call("shell", { command: "x" })))
      expect(error).toBeInstanceOf(Tool.Error)
      expect((error as Tool.Error).message.length).toBeGreaterThan(0)
    }),
  )

  it.effect("nothing remembered means nothing asked", () =>
    Effect.gen(function* () {
      const { asked, guard, call } = harness()
      yield* guard.confirm(call("shell", { command: "x" }))
      expect(asked).toEqual([])
    }),
  )
})
