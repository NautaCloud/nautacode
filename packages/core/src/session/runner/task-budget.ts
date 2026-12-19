export * as TaskBudget from "./task-budget.js"

import type { SessionError } from "@opencode/schema/session-error"
import { TokenUsage } from "@opencode/schema/token-usage"
import type { SessionMessage } from "../message.js"

// A ceiling on what one task may spend, checked before each model request (NC-004). A task is everything since the
// latest user message, so it is read from the saved conversation and survives a restart. What it counts comes from the
// usage and cost the provider reported for each answer: NautaCode has no price list of its own, the provider and the
// server stay authoritative for billing, and a request already in flight is never cut short. The ceiling is therefore
// "stop asking for more once the reported usage reaches it", which can overshoot by one step.

export type Budget = { readonly usd?: number; readonly tokens?: number }

export const ERROR_TYPE = "budget.exhausted"

const positive = (value: string | undefined) => {
  const number = value === undefined || value.trim() === "" ? Number.NaN : Number(value)
  return Number.isFinite(number) && number > 0 ? number : undefined
}

/** `NAUTACODE_TASK_BUDGET_USD` and `NAUTACODE_TASK_BUDGET_TOKENS`; an invalid or non-positive value is ignored. */
export function fromEnv(env: Readonly<Record<string, string | undefined>> = process.env): Budget {
  const usd = positive(env.NAUTACODE_TASK_BUDGET_USD)
  const tokens = positive(env.NAUTACODE_TASK_BUDGET_TOKENS)
  return { ...(usd === undefined ? {} : { usd }), ...(tokens === undefined ? {} : { tokens }) }
}

export type Usage = {
  readonly usd: number
  readonly tokens: number
  /** Answers in the task that reported no cost, so their spend is not in `usd`. */
  readonly withoutCost: number
}

/** The usage the provider reported for the answers since the latest user message. */
export function usage(messages: ReadonlyArray<SessionMessage.Info>): Usage {
  let usd = 0
  let tokens = 0
  let withoutCost = 0
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message === undefined || message.type === "user") break
    if (message.type !== "assistant") continue
    if (message.cost === undefined) withoutCost++
    else usd += message.cost
    if (message.tokens !== undefined) tokens += TokenUsage.total(message.tokens)
  }
  return { usd, tokens, withoutCost }
}

const dollars = (value: number) => `$${value < 0.01 ? value.toFixed(4) : value.toFixed(2)}`

/** The error that ends the task when the reported usage has reached a ceiling, or nothing while it is within it. */
export function check(budget: Budget, messages: ReadonlyArray<SessionMessage.Info>): SessionError.Error | undefined {
  if (budget.usd === undefined && budget.tokens === undefined) return undefined
  const used = usage(messages)
  const reasons: string[] = []
  if (budget.usd !== undefined && used.usd >= budget.usd)
    reasons.push(`${dollars(used.usd)} reported of the ${dollars(budget.usd)} cost budget`)
  if (budget.tokens !== undefined && used.tokens >= budget.tokens)
    reasons.push(`${used.tokens.toLocaleString("en-US")} of the ${budget.tokens.toLocaleString("en-US")} token budget`)
  if (reasons.length === 0) return undefined
  return {
    type: ERROR_TYPE,
    message:
      `Task budget reached (${reasons.join("; ")}). NautaCode stopped asking the model for more. ` +
      "Send a new message to start another task with a fresh budget, or raise NAUTACODE_TASK_BUDGET_USD or NAUTACODE_TASK_BUDGET_TOKENS. " +
      "These figures are what the provider reported; the provider's own billing is authoritative.",
  }
}
