import { afterEach, describe, expect, test } from "bun:test"
import { Transfer } from "./transfer.js"

// NC-012 and NC-024: payload bytes are counted without ever changing or failing a request.

let servers: Array<{ stop(force?: boolean): unknown }> = []
afterEach(() => {
  for (const server of servers) server.stop(true)
  servers = []
})

const serve = (handler: (request: Request) => Response | Promise<Response>) => {
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: handler })
  servers.push(server)
  return { url: `http://127.0.0.1:${server.port}`, host: `127.0.0.1:${server.port}` }
}

const metered = () => {
  const meter = Transfer.make()
  return { meter, fetch: Transfer.measure(fetch as never, meter) }
}

describe("secret kinds", () => {
  test("adds up per session, hands out copies and clears on reset", () => {
    const meter = Transfer.make()
    meter.addKinds("s1", { jwt: 1 })
    meter.addKinds("s1", { jwt: 2, "aws-access-key": 1 })
    meter.addKinds("s2", { jwt: 5 })
    const kinds = meter.kindsBySession()
    expect(kinds.get("s1")).toEqual({ jwt: 3, "aws-access-key": 1 })
    ;(kinds.get("s1") as Record<string, number>).jwt = 999
    expect(meter.kindsBySession().get("s1")?.jwt).toBe(3)
    meter.reset()
    expect(meter.kindsBySession().size).toBe(0)
  })
})

describe("bodySize", () => {
  test("knows the size of strings, buffers, blobs and URL parameters, and not of streams", () => {
    expect(Transfer.bodySize(undefined)).toBe(0)
    expect(Transfer.bodySize(null)).toBe(0)
    expect(Transfer.bodySize("héllo")).toBe(6)
    expect(Transfer.bodySize(new Uint8Array(10))).toBe(10)
    expect(Transfer.bodySize(new ArrayBuffer(7))).toBe(7)
    expect(Transfer.bodySize(new Blob(["abcd"]))).toBe(4)
    expect(Transfer.bodySize(new URLSearchParams({ a: "1" }))).toBe(3)
    expect(Transfer.bodySize(new ReadableStream())).toBeUndefined()
    expect(Transfer.bodySize(new FormData())).toBeUndefined()
  })
})

describe("measure", () => {
  test("counts the request body and the response body, per total, host and session", async () => {
    const server = serve(async (request) => new Response(`echo:${await request.text()}`))
    const { meter, fetch } = metered()
    const response = await fetch(server.url, {
      method: "POST",
      body: "hello",
      headers: { [Transfer.SESSION_HEADER]: "ses_1" },
    })
    expect(await response.text()).toBe("echo:hello")
    expect(meter.total()).toEqual({ requests: 1, sent: 5, received: 10, unmeasured: 0, redacted: 0 })
    expect(meter.byHost().get(server.host)).toEqual({ requests: 1, sent: 5, received: 10, unmeasured: 0, redacted: 0 })
    expect(meter.bySession().get("ses_1")).toEqual({ requests: 1, sent: 5, received: 10, unmeasured: 0, redacted: 0 })
  })

  test("requests without the session header are counted for the host only", async () => {
    const server = serve(() => new Response("ok"))
    const { meter, fetch } = metered()
    await (await fetch(server.url)).text()
    expect(meter.bySession().size).toBe(0)
    expect(meter.total()).toEqual({ requests: 1, sent: 0, received: 2, unmeasured: 0, redacted: 0 })
  })

  test("returns the response untouched: status, headers, body and url", async () => {
    const server = serve(() => new Response("teapot", { status: 418, statusText: "I'm a teapot", headers: { "x-test": "1" } }))
    const { fetch } = metered()
    const original = await globalThis.fetch(`${server.url}/path?q=1`)
    const response = await fetch(`${server.url}/path?q=1`)
    expect(response.status).toBe(418)
    expect(response.statusText).toBe(original.statusText)
    expect(response.headers.get("x-test")).toBe("1")
    expect(response.url).toBe(`${server.url}/path?q=1`)
    expect(await response.text()).toBe("teapot")
  })

  test("a response without a body is returned as is", async () => {
    const server = serve(() => new Response(null, { status: 204 }))
    const { meter, fetch } = metered()
    const response = await fetch(server.url)
    expect(response.status).toBe(204)
    expect(meter.total()).toEqual({ requests: 1, sent: 0, received: 0, unmeasured: 0, redacted: 0 })
  })

  test("a streamed body is counted as it arrives, including what arrived before a cut", async () => {
    const encoder = new TextEncoder()
    const server = serve(
      () =>
        new Response(
          new ReadableStream({
            async start(controller) {
              controller.enqueue(encoder.encode("12345"))
              await Bun.sleep(10)
              controller.enqueue(encoder.encode("6789"))
              await Bun.sleep(10)
              controller.error(new Error("cut"))
            },
          }),
        ),
    )
    const { meter, fetch } = metered()
    const response = await fetch(server.url)
    let text = ""
    await expect(
      (async () => {
        const reader = response.body!.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read()
          if (done) return
          text += decoder.decode(value)
        }
      })(),
    ).rejects.toThrow()
    expect(text).toBe("123456789")
    expect(meter.total().received).toBe(9)
  })

  test("cancelling a response stops the source and keeps the bytes already counted", async () => {
    let cancelled = false
    const server = serve(
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode("first"))
            },
            cancel() {
              cancelled = true
            },
          }),
        ),
    )
    const { meter, fetch } = metered()
    const response = await fetch(server.url)
    const reader = response.body!.getReader()
    await reader.read()
    await reader.cancel()
    await Bun.sleep(30)
    expect(cancelled).toBe(true)
    expect(meter.total().received).toBe(5)
  })

  test("a stream request body is counted as unmeasured, not as zero bytes", async () => {
    const server = serve(async (request) => new Response(String((await request.text()).length)))
    const { meter, fetch } = metered()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("streamed"))
        controller.close()
      },
    })
    const response = await fetch(server.url, { method: "POST", body, duplex: "half" } as RequestInit)
    expect(await response.text()).toBe("8")
    expect(meter.total()).toMatchObject({ requests: 1, sent: 0, unmeasured: 1, redacted: 0 })
  })

  test("a failed request still counts as a request and receives nothing", async () => {
    const { meter, fetch } = metered()
    await expect(fetch("http://127.0.0.1:1/")).rejects.toThrow()
    expect(meter.total()).toEqual({ requests: 1, sent: 0, received: 0, unmeasured: 0, redacted: 0 })
  })

  test("an aborted request rejects like the original fetch", async () => {
    const server = serve(async () => {
      await Bun.sleep(500)
      return new Response("late")
    })
    const { fetch } = metered()
    await expect(fetch(server.url, { signal: AbortSignal.timeout(30) })).rejects.toThrow()
  })

  test("a listener that throws never breaks the request", async () => {
    const server = serve(() => new Response("fine"))
    const { meter, fetch } = metered()
    meter.subscribe(() => {
      throw new Error("listener bug")
    })
    expect(await (await fetch(server.url)).text()).toBe("fine")
  })

  test("listeners hear about each change and can unsubscribe", async () => {
    const server = serve(() => new Response("abc"))
    const { meter, fetch } = metered()
    const heard: Array<string | undefined> = []
    const stop = meter.subscribe((key: Transfer.Key) => heard.push(key.session))
    await (await fetch(server.url, { headers: { [Transfer.SESSION_HEADER]: "ses_x" } })).text()
    expect(heard.length).toBeGreaterThanOrEqual(2)
    expect(new Set(heard)).toEqual(new Set(["ses_x"]))
    stop()
    const before = heard.length
    await (await fetch(server.url)).text()
    expect(heard.length).toBe(before)
  })

  test("reset clears everything", async () => {
    const server = serve(() => new Response("abc"))
    const { meter, fetch } = metered()
    await (await fetch(server.url)).text()
    meter.reset()
    expect(meter.total()).toEqual(Transfer.empty)
    expect(meter.byHost().size).toBe(0)
  })
})
