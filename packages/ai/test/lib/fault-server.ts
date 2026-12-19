/**
 * Deterministic fault-injecting HTTP server for resilience tests (NC-016).
 *
 * It stands in for a remote inference provider so tests can exercise latency, abrupt disconnects, partial SSE
 * frames, duplicated events, throttling and hung connections without network access or paid calls. Every request
 * consumes the next scripted step, so a test states exactly what the provider does and in which order.
 */

export type Step =
  /** A 200 text/event-stream response. `chunks` are written one by one, each already a full SSE frame. */
  | {
      readonly type: "sse"
      readonly chunks: readonly string[]
      /** Delay before the response headers are sent. */
      readonly delayMs?: number
      /** Delay between chunks. */
      readonly chunkDelayMs?: number
      /** Write only this many chunks, then break the connection abruptly (no clean end of stream). */
      readonly cutAfter?: number
      /** With `cutAfter`: also write the first half of the next chunk, leaving an unterminated frame. */
      readonly partial?: boolean
      /** Indexes of chunks that are sent twice in a row. */
      readonly duplicate?: readonly number[]
    }
  /** A complete non-streaming response, such as 401, 429 with Retry-After or 503. */
  | {
      readonly type: "status"
      readonly status: number
      readonly body?: string
      readonly headers?: Readonly<Record<string, string>>
      readonly delayMs?: number
    }
  /** Accept the request and never answer until the client aborts. */
  | { readonly type: "hang" }
  /** Drop the connection before any response bytes. */
  | { readonly type: "reset" }

export type RecordedRequest = {
  readonly method: string
  readonly path: string
  readonly headers: Readonly<Record<string, string>>
  readonly body: string
  /** True once the client disconnected or aborted before the response finished. */
  aborted: boolean
}

export type FaultServer = {
  readonly url: string
  readonly requests: RecordedRequest[]
  /** Replace the script and reset the step cursor. Recorded requests are kept. */
  script(steps: readonly Step[]): void
  stop(): Promise<void>
}

const encoder = new TextEncoder()
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** One SSE `data:` frame from a value. */
export const frame = (data: unknown) => `data: ${typeof data === "string" ? data : JSON.stringify(data)}\n\n`

export const DONE = "data: [DONE]\n\n"

export function startFaultServer(initial: readonly Step[] = [], options: { readonly repeatLast?: boolean } = {}): FaultServer {
  let steps = [...initial]
  let cursor = 0
  const requests: RecordedRequest[] = []

  const next = (): Step | undefined => {
    if (cursor < steps.length) return steps[cursor++]
    return options.repeatLast ? steps[steps.length - 1] : undefined
  }

  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    idleTimeout: 0,
    async fetch(request) {
      const recorded: RecordedRequest = {
        method: request.method,
        path: new URL(request.url).pathname,
        headers: Object.fromEntries(request.headers.entries()),
        body: await request.text(),
        aborted: false,
      }
      requests.push(recorded)
      request.signal.addEventListener("abort", () => {
        recorded.aborted = true
      })

      const step = next()
      if (!step) return new Response("fault-server: script exhausted", { status: 599 })

      if (step.type === "status") {
        if (step.delayMs) await sleep(step.delayMs)
        return new Response(step.body ?? "", { status: step.status, headers: step.headers })
      }

      if (step.type === "hang") {
        await new Promise<void>((resolve) => request.signal.addEventListener("abort", () => resolve()))
        return new Response(null, { status: 499 })
      }

      if (step.type === "reset") {
        // Bun closes the socket without a response once the per-request idle timeout (1 s) expires.
        server.timeout(request, 1)
        await new Promise<void>((resolve) => request.signal.addEventListener("abort", () => resolve()))
        return new Response(null, { status: 499 })
      }

      if (step.delayMs) await sleep(step.delayMs)
      const frames = step.chunks.flatMap((chunk, index) => (step.duplicate?.includes(index) ? [chunk, chunk] : [chunk]))
      const limit = step.cutAfter ?? frames.length
      return new Response(
        new ReadableStream<Uint8Array>({
          async start(controller) {
            for (let index = 0; index < Math.min(limit, frames.length); index += 1) {
              if (index > 0 && step.chunkDelayMs) await sleep(step.chunkDelayMs)
              if (recorded.aborted) return
              controller.enqueue(encoder.encode(frames[index]))
            }
            if (step.cutAfter !== undefined && step.cutAfter < frames.length) {
              if (step.partial) {
                const rest = frames[step.cutAfter] ?? ""
                controller.enqueue(encoder.encode(rest.slice(0, Math.max(1, Math.floor(rest.length / 2)))))
              }
              await sleep(5)
              controller.error(new Error("fault-server: connection cut"))
              return
            }
            controller.close()
          },
        }),
        { status: 200, headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } },
      )
    },
  })

  return {
    url: `http://127.0.0.1:${server.port}`,
    requests,
    script(next) {
      steps = [...next]
      cursor = 0
    },
    stop: () => server.stop(true),
  }
}
