import { afterEach, expect, test } from "bun:test"
import { ai, Message } from "@opencode/ai"
import { OpenAICompatible } from "@opencode/ai/providers/openai-compatible"
import { Transfer } from "@opencode/util/transfer"

// NC-024: a real model request through the metered fetch is counted and attributed to its session by the
// x-nautacode-session-id header that every model request carries.

let server: ReturnType<typeof Bun.serve> | undefined
afterEach(() => server?.stop(true))

test("a model request is counted for its host and session", async () => {
  const sse = `data: ${JSON.stringify({ choices: [{ delta: { content: "hola" } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: () => new Response(sse, { headers: { "content-type": "text/event-stream" } }),
  })
  const meter = Transfer.make()
  const model = OpenAICompatible.model("m", { baseURL: `http://127.0.0.1:${server.port}/v1`, apiKey: "k" })
  const response = await ai.generate({
    model,
    prompt: "say hi",
    http: { headers: { [Transfer.SESSION_HEADER]: "ses_meter" }, fetch: Transfer.measure(fetch as never, meter) as typeof fetch },
  })
  expect(Message.text(response.message)).toBe("hola")
  const session = meter.bySession().get("ses_meter")
  expect(session?.requests).toBe(1)
  expect(session?.sent).toBeGreaterThan(0)
  // The whole event stream arrived, byte for byte.
  expect(session?.received).toBe(new TextEncoder().encode(sse).byteLength)
  expect(meter.byHost().get(`127.0.0.1:${server.port}`)).toEqual(session)
})
