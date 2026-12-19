import { describe, expect, test } from "bun:test"
import { TaskBudget } from "@opencode/core/session/runner/task-budget"
import type { SessionMessage } from "@opencode/core/session/message"

// NC-004: a ceiling on one task's reported usage, read from the saved conversation.

const user = { type: "user" } as unknown as SessionMessage.Info
const assistant = (cost: number | undefined, tokens?: number) =>
  ({
    type: "assistant",
    ...(cost === undefined ? {} : { cost }),
    ...(tokens === undefined ? {} : { tokens: { input: tokens, output: 0, reasoning: 0, cache: { read: 0, write: 0 } } }),
  }) as unknown as SessionMessage.Info

describe("fromEnv", () => {
  test("reads positive numbers and ignores everything else", () => {
    expect(TaskBudget.fromEnv({})).toEqual({})
    expect(TaskBudget.fromEnv({ NAUTACODE_TASK_BUDGET_USD: "2.5", NAUTACODE_TASK_BUDGET_TOKENS: "100000" })).toEqual({
      usd: 2.5,
      tokens: 100000,
    })
    for (const bad of ["", " ", "abc", "0", "-1", "NaN", "Infinity"])
      expect(TaskBudget.fromEnv({ NAUTACODE_TASK_BUDGET_USD: bad, NAUTACODE_TASK_BUDGET_TOKENS: bad })).toEqual({})
  })
})

describe("usage", () => {
  test("sums only the answers after the latest user message", () => {
    const messages = [user, assistant(5, 5000), user, assistant(0.25, 100), assistant(0.5, 300)]
    expect(TaskBudget.usage(messages)).toEqual({ usd: 0.75, tokens: 400, withoutCost: 0 })
  })

  test("a new user message starts a new task with nothing spent", () => {
    expect(TaskBudget.usage([user, assistant(9, 9000), user])).toEqual({ usd: 0, tokens: 0, withoutCost: 0 })
    expect(TaskBudget.usage([])).toEqual({ usd: 0, tokens: 0, withoutCost: 0 })
  })

  test("counts answers that reported no cost, instead of treating them as free", () => {
    expect(TaskBudget.usage([user, assistant(undefined, 100), assistant(1, 50)])).toEqual({ usd: 1, tokens: 150, withoutCost: 1 })
  })
})

describe("check", () => {
  const task = [user, assistant(0.6, 700), assistant(0.6, 700)]

  test("never complains without a budget or while within it", () => {
    expect(TaskBudget.check({}, task)).toBeUndefined()
    expect(TaskBudget.check({ usd: 5, tokens: 10_000 }, task)).toBeUndefined()
    expect(TaskBudget.check({ usd: 5, tokens: 1_401 }, task)).toBeUndefined()
  })

  test("ends the task when the reported cost reaches the ceiling", () => {
    const error = TaskBudget.check({ usd: 1.2 }, task)
    expect(error?.type).toBe(TaskBudget.ERROR_TYPE)
    expect(error?.message).toContain("$1.20 reported of the $1.20 cost budget")
  })

  test("ends the task when the reported tokens reach the ceiling", () => {
    const error = TaskBudget.check({ tokens: 1_400 }, task)
    expect(error?.message).toContain("1,400 of the 1,400 token budget")
  })

  test("names both ceilings when both are reached", () => {
    const message = TaskBudget.check({ usd: 1, tokens: 1_000 }, task)?.message ?? ""
    expect(message).toContain("cost budget")
    expect(message).toContain("token budget")
  })

  test("says what to do next and that the provider's billing is authoritative", () => {
    const message = TaskBudget.check({ usd: 0.01 }, task)?.message ?? ""
    expect(message).toContain("Send a new message")
    expect(message).toContain("NAUTACODE_TASK_BUDGET_USD")
    expect(message).toContain("authoritative")
  })

  test("a fresh task after the exhausted one is within budget again", () => {
    expect(TaskBudget.check({ usd: 1 }, [...task, user])).toBeUndefined()
  })
})
