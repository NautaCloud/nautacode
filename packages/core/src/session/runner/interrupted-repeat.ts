export * as InterruptedRepeat from "./interrupted-repeat.js"

import { Tool } from "@opencode/schema/tool"
import { Effect } from "effect"
import { Permission } from "../../permission.js"
import type { Agent } from "../../agent.js"
import type { SessionSchema } from "../schema.js"

// A call that was running when a process stopped may or may not have completed: the journal cannot tell (see
// docs/design/execution-journal.md, windows W2 and W3). If the model issues the *same* call again, a shell command or
// a deployment could run twice, so the user must confirm, whatever allow rules say about that tool.

/** The permission action asked before an identical call is run again after it was interrupted. */
export const ACTION = "repeat_interrupted"

// Tools that only read: running one again cannot repeat a side effect, so they never ask.
export const READ_ONLY_TOOLS: ReadonlySet<string> = new Set(["read", "glob", "grep", "webfetch", "websearch"])

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value !== null && typeof value === "object"
      ? Object.fromEntries(
          Object.entries(value as Record<string, unknown>)
            .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
            .map(([key, item]) => [key, sortKeys(item)]),
        )
      : value

/** Identifies a call by tool and input, whatever the order of the input's keys. */
export const key = (name: string, input: unknown) => `${name}\0${JSON.stringify(sortKeys(input))}`

export interface Call {
  readonly sessionID: SessionSchema.ID
  readonly agent?: Agent.ID
  readonly messageID: string
  readonly call: { readonly id: string; readonly name: string; readonly input: unknown }
}

/**
 * Remembers, per session and in memory, the calls a restart interrupted. The turn that settles them is the one the
 * model repeats them in, so memory is enough; a second crash before that loses the memory but not the explicit
 * "effects unknown" message the model already received.
 */
export const make = (permission: Pick<Permission.Interface, "assert">) => {
  const interrupted = new Map<SessionSchema.ID, Set<string>>()

  const remember = (sessionID: SessionSchema.ID, name: string, input: unknown) => {
    if (READ_ONLY_TOOLS.has(name)) return
    const keys = interrupted.get(sessionID) ?? new Set<string>()
    keys.add(key(name, input))
    interrupted.set(sessionID, keys)
  }

  const confirm = (input: Call) =>
    Effect.suspend(() => {
      const keys = interrupted.get(input.sessionID)
      const id = key(input.call.name, input.call.input)
      if (!keys?.has(id)) return Effect.void
      return permission
        .assert({
          sessionID: input.sessionID,
          action: ACTION,
          resources: [input.call.name],
          // Nothing to save: an "always" reply must not turn into a standing rule for repeating interrupted calls.
          save: [],
          // `required`: automatic acceptance (`--auto`, the TUI's auto-accept mode) must not answer this one.
          metadata: { tool: input.call.name, input: input.call.input, required: true },
          ...(input.agent === undefined ? {} : { agent: input.agent }),
          source: { type: "tool", messageID: input.messageID, id: input.call.id },
        })
        .pipe(
          // Confirmed once: the same call after this one is a new decision of the model.
          Effect.tap(() => Effect.sync(() => keys.delete(id))),
          // The user declining is a defect (`Permission.DeclinedError`), which the runner already settles as a declined
          // call, so it is left alone. Any other failure, such as a blocking rule, ends the call as a failed tool call.
          Effect.mapError((error) => new Tool.Error({ message: error.message })),
        )
    })

  return { remember, confirm }
}
