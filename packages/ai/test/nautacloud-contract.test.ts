import { afterEach, describe, expect, test } from "bun:test"
import { AIError, ai, Message, ToolDefinition } from "../src/index.js"
import { OpenAICompatible } from "../src/providers/openai-compatible.js"
import { DONE, frame, startFaultServer, type FaultServer } from "./lib/fault-server.js"

// NC-001: NautaCloud AI is reached as an OpenAI-compatible provider with a configurable base URL and key. Nothing here
// calls a NautaCloud host: a local fake plays the endpoint and these tests pin how a provider of that shape behaves for
// success, streaming, tools, and failures. The error bodies are the ones the service's source code sends, read on
// 2026-12-29; they have not been observed from the deployed service, except the 401.

const KEY = "fixture-nautacloud-key-do-not-use"

let server: FaultServer | undefined
afterEach(async () => {
  await server?.stop()
  server = undefined
})

const model = () => OpenAICompatible.model("fixture-model", { baseURL: `${server!.url}/v1`, apiKey: KEY })

const text = (content: string) => frame({ choices: [{ delta: { content } }] })
const finish = (reason: string) => frame({ choices: [{ delta: {}, finish_reason: reason }] })

const failure = async (run: () => Promise<unknown>) => {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error("expected the call to fail")
}

describe("NautaCloud-shaped OpenAI-compatible endpoint", () => {
  test("returns a complete answer and sends the configured key as a bearer token", async () => {
    server = startFaultServer([{ type: "sse", chunks: [text("Hola, "), text("mundo"), finish("stop"), DONE] }])
    const response = await ai.generate({ model: model(), prompt: "hi" })
    expect(Message.text(response.message)).toBe("Hola, mundo")
    expect(server.requests).toHaveLength(1)
    expect(server.requests[0]?.path).toBe("/v1/chat/completions")
    expect(server.requests[0]?.headers.authorization).toBe(`Bearer ${KEY}`)
  })

  test("streams text in order", async () => {
    server = startFaultServer([{ type: "sse", chunks: [text("uno "), text("dos "), text("tres"), finish("stop"), DONE] }])
    const deltas: string[] = []
    for await (const event of ai.stream({ model: model(), prompt: "count" })) {
      if (event.type === "text-delta") deltas.push(event.text)
    }
    expect(deltas.join("")).toBe("uno dos tres")
  })

  test("assembles a tool call that arrives in pieces and finishes with tool_calls", async () => {
    const piece = (call: object) => frame({ choices: [{ delta: { tool_calls: [{ index: 0, ...call }] } }] })
    server = startFaultServer([
      {
        type: "sse",
        chunks: [
          piece({ id: "call_1", type: "function", function: { name: "get_weather", arguments: "" } }),
          piece({ function: { arguments: '{"city":"La ' } }),
          piece({ function: { arguments: 'Habana"}' } }),
          finish("tool_calls"),
          DONE,
        ],
      },
    ])
    const weather = ToolDefinition.make({
      name: "get_weather",
      description: "Weather for a city",
      inputSchema: { type: "object", properties: { city: { type: "string" } }, required: ["city"] },
    })
    const calls: Array<{ name: string; input: unknown }> = []
    for await (const event of ai.stream({ model: model(), prompt: "weather?", tools: [weather] })) {
      if (event.type === "tool-call") calls.push({ name: event.name, input: event.input })
    }
    expect(calls).toEqual([{ name: "get_weather", input: { city: "La Habana" } }])
  })

  test("a rejected key is an authentication failure and the key is never in the message", async () => {
    server = startFaultServer([
      { type: "status", status: 401, body: JSON.stringify({ error: { message: "Invalid API key" } }) },
    ])
    const error = await failure(() => ai.generate({ model: model(), prompt: "hi" }))
    expect(error).toBeInstanceOf(AIError)
    expect((error as AIError).reason._tag).toBe("Authentication")
    expect(String((error as AIError).message)).not.toContain(KEY)
    expect(server.requests).toHaveLength(1)
  })

  test("throttling is a rate limit that carries Retry-After", async () => {
    server = startFaultServer([
      {
        type: "status",
        status: 429,
        headers: { "retry-after": "7" },
        body: JSON.stringify({ error: { message: "slow down" } }),
      },
    ])
    const error = await failure(() => ai.generate({ model: model(), prompt: "hi" }))
    const reason = (error as AIError).reason
    expect(reason._tag).toBe("RateLimit")
    expect(reason._tag === "RateLimit" && reason.retryAfterMs).toBe(7000)
  })

  test("an unavailable service is retryable and not an authentication failure", async () => {
    server = startFaultServer([{ type: "status", status: 503, body: "upstream unavailable" }])
    const error = await failure(() => ai.generate({ model: model(), prompt: "hi" }))
    expect(error).toBeInstanceOf(AIError)
    expect((error as AIError).reason._tag).not.toBe("Authentication")
    expect((error as AIError).isRetryable).toBe(true)
  })

  test("a malformed stream fails instead of returning invented text", async () => {
    server = startFaultServer([{ type: "sse", chunks: ["data: {this is not json\n\n", DONE] }])
    const error = await failure(() => ai.generate({ model: model(), prompt: "hi" }))
    expect(error).toBeInstanceOf(AIError)
  })

  test("a connection cut in the middle of a tool call does not return that tool call", async () => {
    const piece = (call: object) => frame({ choices: [{ delta: { tool_calls: [{ index: 0, ...call }] } }] })
    server = startFaultServer([
      {
        type: "sse",
        chunks: [
          piece({ id: "call_1", type: "function", function: { name: "run_shell", arguments: '{"command":"rm ' } }),
          piece({ function: { arguments: '-rf build"}' } }),
        ],
        cutAfter: 1,
        partial: true,
      },
    ])
    const shell = ToolDefinition.make({
      name: "run_shell",
      description: "Run a command",
      inputSchema: { type: "object", properties: { command: { type: "string" } }, required: ["command"] },
    })
    const calls: unknown[] = []
    const error = await failure(async () => {
      for await (const event of ai.stream({ model: model(), prompt: "clean", tools: [shell] })) {
        if (event.type === "tool-call") calls.push(event)
      }
    })
    expect(error).toBeInstanceOf(AIError)
    // The half-received command was never emitted as a call, so nothing could run it.
    expect(calls).toEqual([])
  })

  const rejection = (status: number, type: string, code: string, message: string, retryAfter?: string) => ({
    type: "status" as const,
    status,
    ...(retryAfter === undefined ? {} : { headers: { "retry-after": retryAfter } }),
    body: JSON.stringify({ error: { message, type, code } }),
  })

  test.each([
    {
      name: "no permission",
      reply: rejection(402, "invalid_request_error", "permission_required", "This account has no permission."),
      tag: "QuotaExceeded",
      retryable: false,
    },
    {
      name: "no subscription",
      reply: rejection(402, "invalid_request_error", "subscription_required", "The AI subscription is not active."),
      tag: "QuotaExceeded",
      retryable: false,
    },
    {
      name: "used up credits",
      reply: rejection(429, "insufficient_quota", "credits_exhausted", "The credits of this subscription are used up."),
      tag: "QuotaExceeded",
      retryable: false,
    },
    {
      name: "too many requests",
      reply: rejection(429, "rate_limit_error", "too_many_requests", "Too many requests.", "1"),
      tag: "RateLimit",
      retryable: true,
    },
    {
      name: "a busy model",
      reply: rejection(429, "rate_limit_error", "model_busy", "The model is busy.", "5"),
      tag: "RateLimit",
      retryable: true,
    },
    {
      name: "a paused service",
      reply: rejection(503, "api_error", "service_paused", "The AI service is paused."),
      tag: "Provider",
      retryable: true,
    },
    {
      name: "an unavailable model",
      reply: rejection(502, "api_error", "model_unavailable", "The model is unavailable."),
      tag: "Provider",
      retryable: true,
    },
    {
      name: "a model the service does not have",
      reply: rejection(400, "invalid_request_error", "invalid_request", 'The model is "ergo"'),
      tag: "InvalidRequest",
      retryable: false,
    },
    {
      name: "a body over the size limit",
      reply: rejection(413, "invalid_request_error", "request_too_large", "The request is too large."),
      tag: "PayloadTooLarge",
      retryable: false,
    },
  ])("classifies $name and keeps the service's message", async ({ reply, tag, retryable }) => {
    server = startFaultServer([reply])
    const error = (await failure(() => ai.generate({ model: model(), prompt: "hi" }))) as AIError
    expect(error.reason._tag).toBe(tag as AIError["reason"]["_tag"])
    expect(error.isRetryable).toBe(retryable)
    expect(error.reason.message).toBe(JSON.parse(reply.body).error.message)
  })

  // The service answers 200, sends the error as one more line and closes without `[DONE]`.
  test("an error in the middle of a stream fails the call, and keep-alive comments are ignored", async () => {
    server = startFaultServer([
      {
        type: "sse",
        chunks: [
          ": keep-alive\n\n",
          text("medio "),
          frame({ error: { message: "The model took too long.", type: "api_error", code: "model_timeout" } }),
        ],
      },
    ])
    const deltas: string[] = []
    const error = (await failure(async () => {
      for await (const event of ai.stream({ model: model(), prompt: "hi" })) {
        if (event.type === "text-delta") deltas.push(event.text)
      }
    })) as AIError
    expect(deltas).toEqual(["medio "])
    expect(error.reason.message).toBe("The model took too long.")
  })
})
