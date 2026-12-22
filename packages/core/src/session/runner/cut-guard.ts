export * as CutGuard from "./cut-guard.js"

import { Effect } from "effect"
import { Permission } from "../../permission.js"
import type { SessionSchema } from "../schema.js"

// Optional choice when an answer is cut off after part of it arrived (NC-007). By default NautaCode retries by itself.
// With `NAUTACODE_ASK_ON_CUT=1` it asks first: yes retries, which starts the answer again from the beginning (nothing is
// resumed, and the provider may charge again); no keeps what arrived and ends the step with the error.

export const ACTION = "retry_after_cut"

export const enabled = (env: Readonly<Record<string, string | undefined>> = process.env) =>
  ["1", "true", "yes", "on"].includes((env.NAUTACODE_ASK_ON_CUT ?? "").trim().toLowerCase())

export const LINE =
  "the answer was cut off after part of it arrived. Yes retries and starts the answer again, which the provider may charge again; no keeps what arrived and stops"

export interface Input {
  readonly sessionID: SessionSchema.ID
  readonly agent?: Parameters<Permission.Interface["assert"]>[0]["agent"]
}

/** True to retry. A no, a blocking rule or nobody to answer keeps what arrived. */
export const confirm =
  (permission: Pick<Permission.Interface, "assert">) =>
  (input: Input): Effect.Effect<boolean> =>
    permission
      .assert({
        sessionID: input.sessionID,
        action: ACTION,
        resources: [LINE],
        save: [],
        // `required`: automatic acceptance (`--auto`, the TUI's auto-accept mode) must not answer this one.
        metadata: { required: true },
        ...(input.agent === undefined ? {} : { agent: input.agent }),
      })
      .pipe(
        Effect.as(true),
        Effect.catchDefect((defect) => (defect instanceof Permission.DeclinedError ? Effect.succeed(false) : Effect.die(defect))),
        Effect.catch(() => Effect.succeed(false)),
      )
