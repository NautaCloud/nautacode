export * as CostGuard from "./cost-guard.js"

import type { Model } from "@opencode/schema/model"
import type { SessionError } from "@opencode/schema/session-error"
import { Effect } from "effect"
import { Permission } from "../../permission.js"
import { SessionUsage } from "../usage.js"
import type { SessionSchema } from "../schema.js"

// Asks before a model request that is expected to be expensive (NC-025). The estimate is only the *input* side of the
// request about to be sent: the size of the conversation so far, priced at the model's catalog input rate as if none of
// it were cached. It cannot see the answer, the tool calls that follow or the later steps of a long task, so it is a
// floor for one request, not a forecast of a task. It is shown as an estimate, and when the model has no catalog rate
// no price is shown and no price threshold is applied.

export type Threshold = { readonly usd?: number; readonly tokens?: number }

export const ACTION = "expensive_request"
export const DECLINED_TYPE = "request.declined"

const positive = (value: string | undefined) => {
  const number = value === undefined || value.trim() === "" ? Number.NaN : Number(value)
  return Number.isFinite(number) && number > 0 ? number : undefined
}

/** `NAUTACODE_CONFIRM_ABOVE_USD` and `NAUTACODE_CONFIRM_ABOVE_TOKENS`; invalid or non-positive values are ignored. */
export function fromEnv(env: Readonly<Record<string, string | undefined>> = process.env): Threshold {
  const usd = positive(env.NAUTACODE_CONFIRM_ABOVE_USD)
  const tokens = positive(env.NAUTACODE_CONFIRM_ABOVE_TOKENS)
  return { ...(usd === undefined ? {} : { usd }), ...(tokens === undefined ? {} : { tokens }) }
}

export type Estimate = {
  readonly tokens: number
  /** Undefined when the model has no catalog rate: nothing is invented. */
  readonly usd?: number
}

export function estimate(costs: Model.Info["cost"], tokens: number): Estimate {
  const safe = Number.isFinite(tokens) && tokens > 0 ? Math.round(tokens) : 0
  if (costs.length === 0) return { tokens: safe }
  const usd = SessionUsage.calculateCost(costs, { input: safe, output: 0, reasoning: 0, cache: { read: 0, write: 0 } })
  return { tokens: safe, usd }
}

/** Which threshold the estimate reaches, if any. A price threshold is not applied to an unknown price. */
export function exceeds(threshold: Threshold, value: Estimate): "usd" | "tokens" | undefined {
  if (threshold.usd !== undefined && value.usd !== undefined && value.usd >= threshold.usd) return "usd"
  if (threshold.tokens !== undefined && value.tokens >= threshold.tokens) return "tokens"
  return undefined
}

const dollars = (value: number) => `$${value < 0.01 ? value.toFixed(4) : value.toFixed(2)}`

/** The line the user is asked about. */
export const describe = (value: Estimate, model: string) =>
  `about ${value.tokens.toLocaleString("en-US")} input tokens${value.usd === undefined ? " (price unknown)" : ` ≈ ${dollars(value.usd)}`} on ${model}, an estimate`

export interface Input {
  readonly sessionID: SessionSchema.ID
  readonly agent?: Parameters<Permission.Interface["assert"]>[0]["agent"]
  readonly model: string
  readonly estimate: Estimate
  readonly threshold: Threshold
}

/**
 * Nothing when the estimate is under the threshold or the user confirms. An error ends the turn without sending the
 * request when the user declines or the rules refuse. The question saves no rule.
 */
export const confirm =
  (permission: Pick<Permission.Interface, "assert">) =>
  (input: Input): Effect.Effect<SessionError.Error | undefined> => {
    if (exceeds(input.threshold, input.estimate) === undefined) return Effect.void as Effect.Effect<undefined>
    const declined = (reason: string): SessionError.Error => ({
      type: DECLINED_TYPE,
      message: `Request not sent: ${reason} The estimate was ${describe(input.estimate, input.model)}. Send a message again to ask once more.`,
    })
    return permission
      .assert({
        sessionID: input.sessionID,
        action: ACTION,
        resources: [describe(input.estimate, input.model)],
        // Nothing to save: a "always" reply must not become a standing rule to skip this question.
        save: [],
        // `required`: automatic acceptance (`--auto`, the TUI's auto-accept mode) must not answer this one.
        metadata: {
          tokens: input.estimate.tokens,
          ...(input.estimate.usd === undefined ? {} : { usd: input.estimate.usd }),
          required: true,
        },
        ...(input.agent === undefined ? {} : { agent: input.agent }),
      })
      .pipe(
        Effect.as(undefined),
        Effect.catchDefect((defect) =>
          defect instanceof Permission.DeclinedError ? Effect.succeed(declined("you declined it.")) : Effect.die(defect),
        ),
        Effect.catch((error) => Effect.succeed(declined(`${error.message}.`.replace(/\.\.$/, ".")))),
      )
  }
