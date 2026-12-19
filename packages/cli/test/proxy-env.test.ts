import { afterEach, describe, expect, test } from "bun:test"

// Locks in the proxy behavior NautaCode relies on (NC-021). The runtime reads the standard proxy variables itself,
// so these tests run a child process with a controlled environment and a local fake proxy, never the real network.

type Seen = { url: string; proxyAuthorization: string | null }

let servers: Array<{ stop(force?: boolean): unknown }> = []
afterEach(() => {
  for (const server of servers) server.stop(true)
  servers = []
})

function fakeProxy() {
  const seen: Seen[] = []
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      seen.push({ url: request.url, proxyAuthorization: request.headers.get("proxy-authorization") })
      return new Response("via-proxy")
    },
  })
  servers.push(server)
  return { seen, port: server.port }
}

/** Runs one fetch in a fresh process so the test process environment is never modified. */
async function fetchInChild(url: string, env: Record<string, string>) {
  const child = Bun.spawn({
    cmd: [
      process.execPath,
      "-e",
      `const r = await fetch(process.argv[1]).then((r) => r.text(), (e) => "error:" + (e.code ?? e.message)); console.log(r)`,
      url,
    ],
    env: { PATH: process.env.PATH ?? "", ...env },
    stdout: "pipe",
    stderr: "pipe",
  })
  const [stdout] = await Promise.all([new Response(child.stdout).text(), child.exited])
  return stdout.trim()
}

describe("proxy environment", () => {
  test("HTTP_PROXY routes plain HTTP requests through the proxy", async () => {
    const proxy = fakeProxy()
    const output = await fetchInChild("http://provider.invalid/v1/chat", { HTTP_PROXY: `http://127.0.0.1:${proxy.port}` })
    expect(output).toBe("via-proxy")
    expect(proxy.seen.map((item) => item.url)).toEqual(["http://provider.invalid/v1/chat"])
  })

  test("proxy credentials in the URL are sent as Proxy-Authorization", async () => {
    const proxy = fakeProxy()
    await fetchInChild("http://provider.invalid/", { HTTP_PROXY: `http://user:pa%24s@127.0.0.1:${proxy.port}` })
    expect(proxy.seen[0]?.proxyAuthorization).toBe(`Basic ${btoa("user:pa$s")}`)
  })

  test("NO_PROXY bypasses the proxy for matching hosts", async () => {
    const proxy = fakeProxy()
    const output = await fetchInChild("http://provider.invalid/", {
      HTTP_PROXY: `http://127.0.0.1:${proxy.port}`,
      NO_PROXY: "provider.invalid",
    })
    expect(output.startsWith("error:")).toBe(true)
    expect(proxy.seen).toEqual([])
  })

  test("the CLI keeps loopback addresses off the proxy", async () => {
    const proxy = fakeProxy()
    const local = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response("local") })
    servers.push(local)
    // Same list that packages/cli/src/index.ts merges into NO_PROXY at startup.
    const output = await fetchInChild(`http://127.0.0.1:${local.port}/`, {
      HTTP_PROXY: `http://127.0.0.1:${proxy.port}`,
      NO_PROXY: "127.0.0.1,localhost,::1",
    })
    expect(output).toBe("local")
    expect(proxy.seen).toEqual([])
  })
})
