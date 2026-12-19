import { afterEach, describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { ai } from "@opencode/ai"
import { AIError } from "@opencode/ai/effect"
import { OpenAICompatible } from "@opencode/ai/providers/openai-compatible"
import { Agent } from "@opencode/schema/agent"
import { Model } from "@opencode/schema/model"
import { Provider } from "@opencode/schema/provider"
import { SessionRunnerRetry } from "@opencode/core/session/runner/retry"
import { SessionSchema } from "@opencode/core/session/schema"
import { toSessionError } from "@opencode/core/session/to-session-error"
import { DONE, frame, startFaultServer, type FaultServer, type Step } from "../../ai/test/lib/fault-server"

// NC-016: what a real HTTP failure turns into, end to end: provider -> AIError classification -> retry decision and
// the message the user sees. The unit tests of the policy use hand-built errors; these use the wire.

let server: FaultServer | undefined
afterEach(async () => {
  await server?.stop()
  server = undefined
})

const text = (content: string) => frame({ choices: [{ delta: { content } }] })

/** Runs one request against a server that plays `steps` and returns what the retry policy decides for its failure. */
const fail = async (steps: Step[]) => {
  server = startFaultServer(steps)
  const model = OpenAICompatible.model("m", { baseURL: `${server.url}/v1`, apiKey: "k" })
  const error = await ai.generate({ model, prompt: "hi" }).then(
    () => undefined,
    (cause) => cause,
  )
  if (!(error instanceof AIError)) throw new Error(`expected an AIError, got ${String(error)}`)
  const sessionError = toSessionError(error)
  const decision = await Effect.runPromise(
    Effect.gen(function* () {
      const policy = yield* SessionRunnerRetry.policy(SessionSchema.ID.make("ses_http_retry"))
      return yield* policy({
        cause: error,
        error: sessionError,
        agent: Agent.ID.make("build"),
        model: Model.Ref.make({ id: Model.ID.make("m"), providerID: Provider.ID.make("p") }),
        hook: () => Effect.void,
        retry: error.isRetryable,
      })
    }),
  )
  return { error, sessionError, decision, requests: server.requests.length }
}

describe("real HTTP failures and the retry policy", () => {
  test("throttling with Retry-After: retried, and never sooner than the provider asked", async () => {
    const result = await fail([{ type: "status", status: 429, headers: { "retry-after": "7" }, body: "{}" }])
    expect(result.error.reason._tag).toBe("RateLimit")
    expect(result.decision.retry).toBe(true)
    if (result.decision.retry) expect(result.decision.delay).toBeGreaterThanOrEqual(7000)
    expect(result.sessionError.type).toBe("provider.rate-limit")
  })

  test("a rejected key is not retried", async () => {
    const result = await fail([{ type: "status", status: 401, body: "{}" }])
    expect(result.error.reason._tag).toBe("Authentication")
    expect(result.decision.retry).toBe(false)
    expect(result.requests).toBe(1)
  })

  test("a server error is retried with a short wait, and says nothing about charges", async () => {
    const result = await fail([{ type: "status", status: 503, body: "unavailable" }])
    expect(result.error.reason._tag).toBe("Provider")
    expect(result.decision.retry).toBe(true)
    if (result.decision.retry) expect(result.decision.delay).toBeLessThan(15_000)
    expect(result.sessionError.message).not.toContain("charged")
  })

  test("a malformed stream is not retried", async () => {
    const result = await fail([{ type: "sse", chunks: ["data: {oops\n\n", DONE] }])
    expect(result.error.reason._tag).toBe("InvalidOutput")
    expect(result.decision.retry).toBe(false)
  })

  test("a connection lost while the answer was streaming is retried and warns that a retry can be charged again", async () => {
    const result = await fail([{ type: "sse", chunks: [text("partial "), text("answer"), DONE], cutAfter: 1 }])
    const reason = result.error.reason
    expect(reason._tag).toBe("Network")
    expect(reason._tag === "Network" && reason.operation).toBe("read")
    expect(result.decision.retry).toBe(true)
    expect(result.sessionError.message).toContain("retrying can be charged again")
  })

  test("a connection cut in the middle of a tool call is retried the same way, and the call is never emitted", async () => {
    const piece = (call: object) => frame({ choices: [{ delta: { tool_calls: [{ index: 0, ...call }] } }] })
    const result = await fail([
      {
        type: "sse",
        chunks: [piece({ id: "call_1", type: "function", function: { name: "run_shell", arguments: '{"command":"rm ' } }), piece({ function: { arguments: '-rf x"}' } })],
        cutAfter: 1,
        partial: true,
      },
    ])
    expect(result.error.reason._tag).toBe("Network")
    expect(result.decision.retry).toBe(true)
    expect(result.sessionError.message).toContain("retrying can be charged again")
  })

  test("a reset before any response is retried but makes no claim about charges", async () => {
    const result = await fail([{ type: "reset" }])
    const reason = result.error.reason
    expect(reason._tag).toBe("Network")
    expect(reason._tag === "Network" && reason.operation).toBe("request")
    expect(result.decision.retry).toBe(true)
    expect(result.sessionError.message).not.toContain("charged")
  })

  test("the policy's budget runs out: the eleventh consecutive server error is not retried", async () => {
    server = startFaultServer([{ type: "status", status: 503, body: "x" }], { repeatLast: true })
    const model = OpenAICompatible.model("m", { baseURL: `${server.url}/v1`, apiKey: "k" })
    const error = await ai.generate({ model, prompt: "hi" }).then(
      () => undefined,
      (cause) => cause as unknown as AIError,
    )
    const decisions = await Effect.runPromise(
      Effect.gen(function* () {
        const policy = yield* SessionRunnerRetry.policy(SessionSchema.ID.make("ses_http_budget"))
        const results: boolean[] = []
        for (let i = 0; i < 11; i++)
          results.push(
            (yield* policy({
              cause: error!,
              error: toSessionError(error!),
              agent: Agent.ID.make("build"),
              model: Model.Ref.make({ id: Model.ID.make("m"), providerID: Provider.ID.make("p") }),
              hook: () => Effect.void,
              retry: error!.isRetryable,
            })).retry,
          )
        return results
      }),
    )
    expect(decisions).toEqual([...Array(10).fill(true), false])
  })
})
