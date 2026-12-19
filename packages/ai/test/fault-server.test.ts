import { afterEach, describe, expect, test } from "bun:test"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { runUntilMarker } from "./lib/crash-process"
import { DONE, frame, startFaultServer, type FaultServer } from "./lib/fault-server"

let server: FaultServer | undefined
afterEach(async () => {
  await server?.stop()
  server = undefined
})

/** Reads a response body, returning what arrived and whether the stream ended cleanly. */
async function drain(response: Response) {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let text = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return { text, clean: true }
      text += decoder.decode(value, { stream: true })
    }
  } catch {
    return { text, clean: false }
  }
}

const frames = (text: string) => text.split("\n\n").filter(Boolean)

describe("fault server", () => {
  test("streams a complete response in order and records the request", async () => {
    server = startFaultServer([{ type: "sse", chunks: [frame({ n: 1 }), frame({ n: 2 }), DONE] }])
    const response = await fetch(`${server.url}/v1/chat`, {
      method: "POST",
      headers: { authorization: "Bearer test" },
      body: JSON.stringify({ model: "fake" }),
    })
    const result = await drain(response)
    expect(response.headers.get("content-type")).toBe("text/event-stream")
    expect(result.clean).toBe(true)
    expect(frames(result.text)).toEqual(['data: {"n":1}', 'data: {"n":2}', "data: [DONE]"])
    expect(server.requests).toHaveLength(1)
    expect(server.requests[0]).toMatchObject({ method: "POST", path: "/v1/chat", body: '{"model":"fake"}' })
    expect(server.requests[0]?.headers.authorization).toBe("Bearer test")
  })

  test("answers throttling and server errors with their headers", async () => {
    server = startFaultServer([
      { type: "status", status: 429, headers: { "retry-after": "7" }, body: "slow down" },
      { type: "status", status: 503 },
      { type: "status", status: 401, body: "bad key" },
    ])
    const first = await fetch(server.url)
    expect([first.status, first.headers.get("retry-after"), await first.text()]).toEqual([429, "7", "slow down"])
    expect((await fetch(server.url)).status).toBe(503)
    expect((await fetch(server.url)).status).toBe(401)
  })

  test("cuts the connection after N frames without a clean end", async () => {
    server = startFaultServer([{ type: "sse", chunks: [frame(1), frame(2), frame(3), DONE], cutAfter: 2 }])
    const result = await drain(await fetch(server.url))
    expect(result.clean).toBe(false)
    expect(frames(result.text)).toEqual(["data: 1", "data: 2"])
  })

  test("leaves an unterminated frame when the cut is partial", async () => {
    server = startFaultServer([
      { type: "sse", chunks: [frame(1), frame({ tool: "write_file", args: "x".repeat(40) })], cutAfter: 1, partial: true },
    ])
    const result = await drain(await fetch(server.url))
    expect(result.clean).toBe(false)
    expect(result.text.startsWith("data: 1\n\n")).toBe(true)
    expect(result.text.endsWith("\n\n")).toBe(false)
    expect(result.text).toContain('data: {"tool":"write_file"')
  })

  test("sends duplicated events when asked", async () => {
    server = startFaultServer([{ type: "sse", chunks: [frame("a"), frame("b"), DONE], duplicate: [1] }])
    const result = await drain(await fetch(server.url))
    expect(frames(result.text)).toEqual(["data: a", "data: b", "data: b", "data: [DONE]"])
  })

  test("adds latency before the response", async () => {
    server = startFaultServer([{ type: "sse", chunks: [DONE], delayMs: 120 }])
    const started = performance.now()
    await drain(await fetch(server.url))
    expect(performance.now() - started).toBeGreaterThanOrEqual(100)
  })

  test("a hung request is recorded as aborted once the client gives up", async () => {
    server = startFaultServer([{ type: "hang" }])
    const controller = new AbortController()
    const pending = fetch(server.url, { signal: controller.signal }).catch((error) => error)
    await Bun.sleep(50)
    controller.abort()
    expect(await pending).toBeInstanceOf(Error)
    await Bun.sleep(50)
    expect(server.requests[0]?.aborted).toBe(true)
  })

  test("a reset drops the connection before any response", async () => {
    server = startFaultServer([{ type: "reset" }])
    const result = await fetch(server.url).then(
      (response) => response.status,
      () => "rejected",
    )
    expect(result).toBe("rejected")
  })

  test("reports an exhausted script instead of inventing a response", async () => {
    server = startFaultServer([{ type: "status", status: 200, body: "ok" }])
    expect((await fetch(server.url)).status).toBe(200)
    expect((await fetch(server.url)).status).toBe(599)
  })

  test("repeatLast keeps answering with the final step", async () => {
    server = startFaultServer([{ type: "status", status: 503 }], { repeatLast: true })
    expect([(await fetch(server.url)).status, (await fetch(server.url)).status]).toEqual([503, 503])
  })

  test("script() restarts the cursor and keeps recorded requests", async () => {
    server = startFaultServer([{ type: "status", status: 500 }])
    await fetch(server.url)
    server.script([{ type: "status", status: 200 }])
    expect((await fetch(server.url)).status).toBe(200)
    expect(server.requests).toHaveLength(2)
  })
})

describe("crash process", () => {
  test("kills the child at the marker so later work never happens", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "crash-"))
    const file = path.join(dir, "journal.txt")
    try {
      const script = `
        import { appendFileSync } from "node:fs"
        appendFileSync(${JSON.stringify(file)}, "before\\n")
        console.log("AFTER_JOURNAL")
        await new Promise((resolve) => setTimeout(resolve, 1500))
        appendFileSync(${JSON.stringify(file)}, "after\\n")
        console.log("FINISHED")
      `
      const result = await runUntilMarker({ cmd: [process.execPath, "-e", script], marker: "AFTER_JOURNAL" })
      expect(result.killed).toBe(true)
      expect(result.signal).toBe("SIGKILL")
      expect(result.stdout).not.toContain("FINISHED")
      expect(await readFile(file, "utf8")).toBe("before\n")
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("reports a child that finishes without reaching the marker", async () => {
    const result = await runUntilMarker({ cmd: [process.execPath, "-e", 'console.log("done")'], marker: "NEVER" })
    expect(result.killed).toBe(false)
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain("done")
  })
})
