export * as HoldGuard from "./hold-guard.js"

import type { SessionError } from "@opencode/schema/session-error"
import { Effect } from "effect"
import { Permission } from "../../permission.js"
import type { SessionSchema } from "../schema.js"

// An optional pause after a long outage (NC-008). With `NAUTACODE_HOLD_AFTER_MINUTES` set, a request that was waiting
// for a provider that has been unreachable for at least that long is not sent until the person says yes: what they
// asked may be out of date, because files can change while the agent waits. Off by default. It only knows outages
// this process saw, it compares no files, and it asks once per outage, not on every retry.

export const ACTION = "resume_after_outage"
export const DECLINED_TYPE = "request.declined"

/** Minutes in `NAUTACODE_HOLD_AFTER_MINUTES` as milliseconds; invalid or non-positive values leave it off. */
export function fromEnv(env: Readonly<Record<string, string | undefined>> = process.env): number | undefined {
  const raw = env.NAUTACODE_HOLD_AFTER_MINUTES?.trim()
  const minutes = raw === undefined || raw === "" ? Number.NaN : Number(raw)
  return Number.isFinite(minutes) && minutes > 0 ? minutes * 60_000 : undefined
}

export const describe = (provider: string, outageMs: number) =>
  `the connection to ${provider} was down for ${Math.max(1, Math.floor(outageMs / 60_000))} minutes; files may have changed since you sent your message, so check before the request goes out`

export interface Input {
  readonly sessionID: SessionSchema.ID
  readonly agent?: Parameters<Permission.Interface["assert"]>[0]["agent"]
  readonly provider: string
  /** Milliseconds the provider has been disconnected, or undefined when it is not. */
  readonly outageMs: number | undefined
  readonly thresholdMs: number | undefined
  /** The `outageMs`-independent id of the outage already confirmed, so it is asked once. */
  readonly alreadyConfirmed: boolean
}

export type Result =
  | { readonly status: "continue"; readonly asked: boolean }
  | { readonly status: "declined"; readonly error: SessionError.Error }

export const confirm =
  (permission: Pick<Permission.Interface, "assert">) =>
  (input: Input): Effect.Effect<Result> => {
    if (input.thresholdMs === undefined || input.outageMs === undefined || input.outageMs < input.thresholdMs || input.alreadyConfirmed)
      return Effect.succeed({ status: "continue", asked: false })
    const line = describe(input.provider, input.outageMs)
    const declined = (reason: string): Result => ({
      status: "declined",
      error: { type: DECLINED_TYPE, message: `Request not sent: ${reason} ${line}. Send a message again to try once more.` },
    })
    return permission
      .assert({
        sessionID: input.sessionID,
        action: ACTION,
        resources: [line],
        save: [],
        // `required`: automatic acceptance (`--auto`, the TUI's auto-accept mode) must not answer this one.
        metadata: { provider: input.provider, outageMinutes: Math.floor(input.outageMs / 60_000), required: true },
        ...(input.agent === undefined ? {} : { agent: input.agent }),
      })
      .pipe(
        Effect.as<Result>({ status: "continue", asked: true }),
        Effect.catchDefect((defect) =>
          defect instanceof Permission.DeclinedError ? Effect.succeed(declined("you declined it.")) : Effect.die(defect),
        ),
        Effect.catch((error) => Effect.succeed(declined(`${error.message}.`.replace(/\.\.$/, ".")))),
      )
  }
