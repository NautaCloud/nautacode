export * as DataGuard from "./data-guard.js"

import type { SessionError } from "@opencode/schema/session-error"
import { Transfer } from "@opencode/util/transfer"
import { Effect } from "effect"
import { Permission } from "../../permission.js"
import type { SessionSchema } from "../schema.js"

// Pauses and asks when a session has moved a given amount of data (NC-024). `NAUTACODE_DATA_PAUSE_MB` sets the amount.
// The count is NautaCode's own: request and response bodies this process sent and received for the session, after
// decompression and without headers or TLS, so it is not what a carrier bills (see docs/transfer.md). It is only
// checked before a model request, so a single long answer can pass the line before the question is asked. After you
// confirm, the next question comes when the session has moved another full threshold, not on every request.

export const ACTION = "data_threshold"
export const DECLINED_TYPE = "request.declined"
const MB = 1024 * 1024

/** `NAUTACODE_DATA_PAUSE_MB` in megabytes; invalid or non-positive values turn the pause off. */
export function fromEnv(env: Readonly<Record<string, string | undefined>> = process.env): number | undefined {
  const raw = env.NAUTACODE_DATA_PAUSE_MB?.trim()
  const megabytes = raw === undefined || raw === "" ? Number.NaN : Number(raw)
  return Number.isFinite(megabytes) && megabytes > 0 ? megabytes * MB : undefined
}

/** How many whole thresholds `used` has reached. */
export const level = (used: number, threshold: number) => Math.floor(used / threshold)

/** Bytes this process has sent and received for the session (the meter resets with the process). */
export const usedBy = (sessionID: string, meter: Transfer.Meter = Transfer.meter) => {
  const totals = meter.bySession().get(sessionID)
  return totals === undefined ? 0 : totals.sent + totals.received
}

const megabytes = (bytes: number) => `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0)} MB`

export const describe = (used: number, threshold: number) =>
  `this session has moved ${megabytes(used)} of data (your pause point is ${megabytes(threshold)}), by NautaCode's own count, not your carrier's`

export interface Input {
  readonly sessionID: SessionSchema.ID
  readonly agent?: Parameters<Permission.Interface["assert"]>[0]["agent"]
  readonly used: number
  readonly threshold: number | undefined
  /** Thresholds already confirmed for this session. */
  readonly confirmed: number
}

export type Result =
  | { readonly status: "continue"; readonly confirmed: number }
  | { readonly status: "declined"; readonly error: SessionError.Error }

export const confirm =
  (permission: Pick<Permission.Interface, "assert">) =>
  (input: Input): Effect.Effect<Result> => {
    const now = input.threshold === undefined ? 0 : level(input.used, input.threshold)
    if (input.threshold === undefined || now <= input.confirmed)
      return Effect.succeed({ status: "continue", confirmed: input.confirmed })
    const line = describe(input.used, input.threshold)
    const declined = (reason: string): Result => ({
      status: "declined",
      error: { type: DECLINED_TYPE, message: `Request not sent: ${reason} ${line}. Send a message again to ask once more.` },
    })
    return permission
      .assert({
        sessionID: input.sessionID,
        action: ACTION,
        resources: [line],
        // A "always" reply must not become a standing rule to skip this question.
        save: [],
        // `required`: automatic acceptance (`--auto`, the TUI's auto-accept mode) must not answer this one.
        metadata: { used: input.used, threshold: input.threshold, required: true },
        ...(input.agent === undefined ? {} : { agent: input.agent }),
      })
      .pipe(
        Effect.as<Result>({ status: "continue", confirmed: now }),
        Effect.catchDefect((defect) =>
          defect instanceof Permission.DeclinedError ? Effect.succeed(declined("you declined it.")) : Effect.die(defect),
        ),
        Effect.catch((error) => Effect.succeed(declined(`${error.message}.`.replace(/\.\.$/, ".")))),
      )
  }
