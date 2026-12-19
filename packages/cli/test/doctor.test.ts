import { afterEach, describe, expect, test } from "bun:test"
import {
  checkClock,
  checkDisk,
  checkPaths,
  checkProxy,
  checkUrl,
  detectLang,
  exitCode,
  redactUrl,
  render,
  run,
  usesProxy,
  type Deps,
} from "../src/doctor"

const MB = 1024 * 1024
const NOW = Date.UTC(2026, 11, 18, 12, 0, 0)

function deps(overrides: Partial<Deps> = {}): Deps {
  return {
    env: {},
    now: () => NOW,
    exists: async () => true,
    probeWrite: async () => {},
    freeBytes: async () => 10_000 * MB,
    fetch: async () => new Response("ok", { headers: { date: new Date(NOW).toUTCString() } }),
    ...overrides,
  }
}

const failing = (code: string, name = "Error") => async () => {
  throw Object.assign(new Error(code), { code, name })
}

let servers: Array<{ stop(force?: boolean): unknown }> = []
afterEach(() => {
  for (const server of servers) server.stop(true)
  servers = []
})

describe("redaction", () => {
  test("keeps only the protocol and host of a URL", () => {
    expect(redactUrl("https://user:secret@api.example.com/v1/chat?key=abc#x")).toBe("https://api.example.com")
    expect(redactUrl("http://127.0.0.1:8080/")).toBe("http://127.0.0.1:8080")
    expect(redactUrl("not a url")).toBe("<invalid url>")
  })

  test("a token embedded in the URL path never reaches the report", async () => {
    const results = await run({
      paths: {},
      dataDir: "/data",
      urls: ["https://gateway.example.com/hooks/T0K3N-in-path/v1"],
      deps: deps(),
    })
    const output = JSON.stringify(results) + render(results, "en") + render(results, "es")
    expect(output).not.toContain("T0K3N")
    expect(output).toContain("https://gateway.example.com")
  })

  test("a report never contains secrets from proxies or URLs", async () => {
    const results = await run({
      paths: {},
      dataDir: "/data",
      urls: ["https://user:secret@api.example.com/?key=abc"],
      deps: deps({ env: { HTTPS_PROXY: "http://puser:psecret@proxy.example:3128" } }),
    })
    const output = JSON.stringify(results) + render(results, "en")
    expect(output).not.toContain("secret")
    expect(output).not.toContain("abc")
    expect(output).toContain("***@proxy.example:3128")
  })
})

describe("language", () => {
  test("picks Spanish from the locale and falls back to English", () => {
    expect(detectLang({ LANG: "es_CU.UTF-8" })).toBe("es")
    expect(detectLang({ NAUTACODE_LANG: "es", LANG: "en_US.UTF-8" })).toBe("es")
    expect(detectLang({ LANG: "en_US.UTF-8" })).toBe("en")
    expect(detectLang({})).toBe("en")
  })

  test("renders every status in both languages with text markers", async () => {
    const results = await checkPaths({ data: "/d" }, deps({ probeWrite: async () => Promise.reject(new Error("EACCES")) }))
    expect(render(results, "en")).toContain("[FAIL] data directory is not writable: /d")
    expect(render(results, "es")).toContain("[FAIL] El directorio data no es escribible: /d")
    expect(render(results, "es")).toContain("fallo(s)")
  })
})

describe("paths and disk", () => {
  test("reports writable, missing and unwritable directories", async () => {
    const results = await checkPaths(
      { config: "/ok", data: "/missing", cache: "/ro" },
      deps({
        exists: async (path) => path !== "/missing",
        probeWrite: async (dir) => {
          if (dir === "/ro") throw new Error("EACCES")
        },
      }),
    )
    expect(results.map((item) => [item.id, item.status])).toEqual([
      ["path.config", "ok"],
      ["path.data", "warn"],
      ["path.cache", "fail"],
    ])
  })

  test("warns and fails on low disk space", async () => {
    expect((await checkDisk("/d", deps({ freeBytes: async () => 2_000 * MB }))).status).toBe("ok")
    expect((await checkDisk("/d", deps({ freeBytes: async () => 200 * MB }))).status).toBe("warn")
    expect((await checkDisk("/d", deps({ freeBytes: async () => 10 * MB }))).status).toBe("fail")
    expect((await checkDisk("/d", deps({ freeBytes: async () => undefined }))).status).toBe("warn")
  })
})

describe("proxy and certificates", () => {
  test("reports no proxy when none is set", async () => {
    expect((await checkProxy(deps())).map((item) => item.status)).toEqual(["ok"])
  })

  test("fails an invalid proxy URL and a missing CA file", async () => {
    const results = await checkProxy(
      deps({ env: { HTTPS_PROXY: "proxy.example:3128", NODE_EXTRA_CA_CERTS: "/missing.pem" }, exists: async () => false }),
    )
    expect(results.map((item) => [item.id, item.status])).toEqual([
      ["proxy.HTTPS_PROXY", "fail"],
      ["ca", "fail"],
    ])
  })

  test("NO_PROXY decides whether a URL goes through the proxy", () => {
    const env = { HTTPS_PROXY: "http://proxy:3128", NO_PROXY: "intranet.example,.corp.example" }
    expect(usesProxy(env, new URL("https://api.example.com"))).toBe(true)
    expect(usesProxy(env, new URL("https://intranet.example"))).toBe(false)
    expect(usesProxy(env, new URL("https://wiki.corp.example"))).toBe(false)
    expect(usesProxy({}, new URL("https://api.example.com"))).toBe(false)
  })
})

describe("reachability", () => {
  test("a reachable host is ok, including a 401 (credentials are not checked)", async () => {
    const ok = await checkUrl("https://api.example.com", deps())
    expect(ok.result.status).toBe("ok")
    const unauthorized = await checkUrl("https://api.example.com", deps({ fetch: async () => new Response("", { status: 401 }) }))
    expect(unauthorized.result.status).toBe("ok")
    expect(unauthorized.result.message.en).toContain("credentials not checked")
  })

  test("classifies HTTP statuses", async () => {
    const at = (status: number) => checkUrl("https://a.example", deps({ fetch: async () => new Response("", { status }) }))
    expect((await at(407)).result.status).toBe("fail")
    expect((await at(429)).result.status).toBe("warn")
    expect((await at(503)).result.status).toBe("warn")
  })

  test.each([
    ["ENOTFOUND", "DNS"],
    ["ConnectionRefused", "refused"],
    ["DEPTH_ZERO_SELF_SIGNED_CERT", "certificate"],
    ["UNABLE_TO_VERIFY_LEAF_SIGNATURE", "certificate"],
    ["ECONNRESET", "closed unexpectedly"],
  ])("classifies the network error %s", async (code, expected) => {
    const { result } = await checkUrl("https://a.example", deps({ fetch: failing(code) }))
    expect(result.status).toBe("fail")
    expect(result.message.en).toContain(expected)
    expect(result.hint).toBeDefined()
  })

  test("a timeout is reported as no answer", async () => {
    const { result } = await checkUrl("https://a.example", deps({ fetch: failing("", "TimeoutError") }))
    expect(result.message.en).toContain("no answer")
  })

  test("the certificate hint points to NODE_EXTRA_CA_CERTS and never suggests disabling verification", async () => {
    const { result } = await checkUrl("https://a.example", deps({ fetch: failing("DEPTH_ZERO_SELF_SIGNED_CERT") }))
    expect(result.hint?.en).toContain("NODE_EXTRA_CA_CERTS")
    expect(result.hint?.en).toContain("Never disable verification")
  })

  test("a DNS error mentions the proxy when one applies", async () => {
    const { result } = await checkUrl(
      "https://a.example",
      deps({ env: { HTTPS_PROXY: "http://proxy:3128" }, fetch: failing("ENOTFOUND") }),
    )
    expect(result.hint?.en).toContain("proxy")
  })

  test("rejects invalid and non-http URLs without a request", async () => {
    let calls = 0
    const counting = deps({
      fetch: async () => {
        calls += 1
        return new Response("")
      },
    })
    expect((await checkUrl("nope", counting)).result.status).toBe("fail")
    expect((await checkUrl("ftp://a.example", counting)).result.status).toBe("fail")
    expect(calls).toBe(0)
  })

  test("works against a real local server", async () => {
    const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response("pong") })
    servers.push(server)
    const live = await checkUrl(`http://127.0.0.1:${server.port}/`, { ...deps(), fetch: (url, init) => fetch(url, init) })
    expect(live.result.status).toBe("ok")
    expect(live.serverDate).toBeNumber()
    const port = server.port
    server.stop(true)
    const refused = await checkUrl(`http://127.0.0.1:${port}/`, { ...deps(), fetch: (url, init) => fetch(url, init) })
    expect(refused.result.status).toBe("fail")
  })
})

describe("clock", () => {
  test("compares the server date with the local clock", () => {
    expect(checkClock([], NOW)).toBeUndefined()
    expect(checkClock([NOW - 30_000], NOW)?.status).toBe("ok")
    expect(checkClock([NOW - 5 * 60_000], NOW)?.status).toBe("warn")
    expect(checkClock([NOW + 20 * 60_000], NOW)?.status).toBe("fail")
  })
})

describe("run", () => {
  test("without URLs it makes no request and says so", async () => {
    let calls = 0
    const results = await run({
      paths: { data: "/d" },
      dataDir: "/d",
      urls: [],
      deps: deps({
        fetch: async () => {
          calls += 1
          return new Response("")
        },
      }),
    })
    expect(calls).toBe(0)
    expect(results.at(-1)?.id).toBe("urls")
    expect(exitCode(results)).toBe(0)
  })

  test("exit code is 1 when any check fails", async () => {
    const results = await run({ paths: {}, dataDir: "/d", urls: ["https://a.example"], deps: deps({ fetch: failing("ENOTFOUND") }) })
    expect(exitCode(results)).toBe(1)
  })

  test("a skewed clock from a reachable server is reported", async () => {
    const results = await run({
      paths: {},
      dataDir: "/d",
      urls: ["https://a.example"],
      deps: deps({ fetch: async () => new Response("", { headers: { date: new Date(NOW - 30 * 60_000).toUTCString() } }) }),
    })
    expect(results.find((item) => item.id === "clock")?.status).toBe("fail")
  })
})
