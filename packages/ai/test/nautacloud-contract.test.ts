import { afterEach, describe, expect, test } from "bun:test"
import { AIError, ai, Message, ToolDefinition } from "../src/index.js"
import { OpenAICompatible } from "../src/providers/openai-compatible.js"
import { DONE, frame, startFaultServer, type FaultServer } from "./lib/fault-server.js"

// NC-001: NautaCloud AI is reached as an OpenAI-compatible provider with a configurable base URL and key. Its real API
// contract is not confirmed, so nothing here names a NautaCloud host, model or rate: a local fake plays the endpoint
// and these tests pin how a provider of that shape behaves for success, streaming, tools, and failures.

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
})
