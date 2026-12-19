import { afterEach, describe, expect, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

// NC-028: a default NautaCode process must not contact any host on its own. Every proxy variable points at a local
// recorder, so any outgoing HTTP(S) request the runtime makes would reach it. Loopback is exempt (NO_PROXY), which
// is how the CLI talks to its own server. Limits: this sees traffic the runtime sends through its proxy-aware fetch,
// not raw sockets or direct DNS lookups, and only the paths this test exercises (start-up, idle, local commands).

type Capture = { readonly port: number; readonly seen: string[]; stop: () => void }

const capture = (): Capture => {
  const seen: string[] = []
  const server = Bun.listen({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      data(socket, data) {
        seen.push(new TextDecoder().decode(data).split("\r\n")[0] ?? "")
        socket.end()
      },
      open() {},
      close() {},
    },
  })
  return { port: server.port, seen, stop: () => server.stop(true) }
}

let cleanups: Array<() => Promise<void> | void> = []
afterEach(async () => {
  for (const cleanup of cleanups.reverse()) await cleanup()
  cleanups = []
})

const environment = async (recorder: Capture) => {
  const home = await mkdtemp(path.join(tmpdir(), "nautacode-hosts-"))
  cleanups.push(() => rm(home, { recursive: true, force: true }))
  const proxy = `http://127.0.0.1:${recorder.port}`
  return {
    PATH: process.env.PATH ?? "",
    HOME: home,
    XDG_CONFIG_HOME: path.join(home, "c"),
    XDG_DATA_HOME: path.join(home, "d"),
    XDG_CACHE_HOME: path.join(home, "ca"),
    XDG_STATE_HOME: path.join(home, "s"),
    HTTP_PROXY: proxy,
    HTTPS_PROXY: proxy,
    ALL_PROXY: proxy,
    http_proxy: proxy,
    https_proxy: proxy,
    all_proxy: proxy,
  }
}

const cli = (args: string[], env: Record<string, string>) =>
  Bun.spawn({ cmd: [process.execPath, "run", "--cwd", path.resolve(import.meta.dir, ".."), "src/index.ts", ...args], env, stdout: "pipe", stderr: "pipe" })

describe("a default NautaCode process contacts no host on its own", () => {
  test("control: the recorder does see an outgoing request", async () => {
    const recorder = capture()
    cleanups.push(() => recorder.stop())
    const env = await environment(recorder)
    const child = Bun.spawn({
      cmd: [process.execPath, "-e", 'await fetch("http://example.invalid/probe").catch(() => {})'],
      env,
      stdout: "pipe",
      stderr: "pipe",
    })
    await child.exited
    expect(recorder.seen.length).toBeGreaterThan(0)
    expect(recorder.seen[0]).toContain("example.invalid")
  })

  test("--version, --help and doctor without a URL make no request", async () => {
    const recorder = capture()
    cleanups.push(() => recorder.stop())
    const env = await environment(recorder)
    for (const args of [["--version"], ["--help"], ["doctor"]]) {
      const child = cli(args, env)
      expect(await child.exited).toBe(0)
    }
    expect(recorder.seen).toEqual([])
  }, 60_000)

  test("the server starts, idles and answers locally without contacting any host", async () => {
    const recorder = capture()
    cleanups.push(() => recorder.stop())
    const env = await environment(recorder)
    const port = 20_000 + Math.floor(Math.random() * 20_000)
    const server = cli(["serve", "--port", String(port), "--hostname", "127.0.0.1"], env)
    cleanups.push(async () => {
      server.kill("SIGKILL")
      await server.exited
    })
    // Wait until it reports that it is listening (it writes to stderr or stdout, so read both).
    const decoder = new TextDecoder()
    let output = ""
    const pump = async (stream: ReadableStream<Uint8Array>) => {
      for await (const chunk of stream) output += decoder.decode(chunk)
    }
    void pump(server.stdout)
    void pump(server.stderr)
    const deadline = Date.now() + 30_000
    while (!output.includes("server listening") && Date.now() < deadline && server.exitCode === null) await Bun.sleep(200)
    expect(output).toContain("server listening")
    // The server answers (401 without the password) on its own port, then sits idle long enough for any start-up
    // refresh, update check or telemetry to have fired.
    const answer = await fetch(`http://127.0.0.1:${port}/api/health`)
    expect(answer.status).toBe(401)
    await Bun.sleep(8_000)
    expect(recorder.seen).toEqual([])
  }, 90_000)
})
