import { afterEach, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

// NC coexistence: NautaCode must run next to an existing OpenCode installation without reading, changing or
// creating anything inside OpenCode's directories (CLAUDE.md: "Do not overwrite or migrate existing OpenCode user
// data"). The test seeds OpenCode-looking data in every XDG root, runs the real server, and compares a fingerprint
// of those directories before and after. It covers the XDG roots only, not a project's own `.opencode` folder, and a
// stock OpenCode binary is not run against NautaCode's data.

let cleanups: Array<() => Promise<void> | void> = []
afterEach(async () => {
  for (const cleanup of cleanups.reverse()) await cleanup()
  cleanups = []
})

const walk = async (dir: string): Promise<string[]> => {
  const out: string[] = []
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(`${full}/`, ...(await walk(full)))
    else out.push(full)
  }
  return out.sort()
}

const fingerprint = async (dir: string) => {
  const result: Record<string, string> = {}
  for (const file of await walk(dir)) {
    if (file.endsWith("/")) {
      result[file] = "dir"
      continue
    }
    const info = await stat(file)
    result[file] = `${createHash("sha256").update(await readFile(file)).digest("hex")}:${info.size}:${info.mtimeMs}`
  }
  return result
}

test("running the server leaves an existing OpenCode installation untouched and uses its own directories", async () => {
  const home = await mkdtemp(path.join(tmpdir(), "nautacode-coexist-"))
  cleanups.push(() => rm(home, { recursive: true, force: true }))
  const roots = { data: path.join(home, "d"), config: path.join(home, "c"), cache: path.join(home, "ca"), state: path.join(home, "s") }
  const seeded: string[] = []
  for (const root of Object.values(roots)) {
    const dir = path.join(root, "opencode")
    await mkdir(path.join(dir, "nested"), { recursive: true })
    await writeFile(path.join(dir, "sentinel.txt"), "belongs to OpenCode\n")
    await writeFile(path.join(dir, "nested", "opencode.db"), "not a real database")
    seeded.push(dir)
  }
  await writeFile(path.join(roots.config, "opencode", "opencode.json"), '{"model":"keep-me"}\n')

  const before = await Promise.all(seeded.map(fingerprint))

  const port = 20_000 + Math.floor(Math.random() * 20_000)
  const server = Bun.spawn({
    cmd: [process.execPath, "run", "--cwd", path.resolve(import.meta.dir, ".."), "src/index.ts", "serve", "--port", String(port), "--hostname", "127.0.0.1"],
    env: {
      PATH: process.env.PATH ?? "",
      HOME: home,
      XDG_DATA_HOME: roots.data,
      XDG_CONFIG_HOME: roots.config,
      XDG_CACHE_HOME: roots.cache,
      XDG_STATE_HOME: roots.state,
    },
    stdout: "pipe",
    stderr: "pipe",
  })
  cleanups.push(async () => {
    server.kill("SIGKILL")
    await server.exited
  })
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
  // Let start-up work (migrations, state files) finish.
  await Bun.sleep(3_000)
  server.kill("SIGTERM")
  await server.exited

  // OpenCode's directories are byte for byte and timestamp for timestamp what they were.
  const after = await Promise.all(seeded.map(fingerprint))
  expect(after).toEqual(before)

  // NautaCode wrote to its own directories, next to them.
  const created = (await Promise.all(Object.values(roots).map((root) => readdir(root)))).flat()
  expect(created).toContain("nautacode")
  expect(await readdir(path.join(roots.data, "nautacode"))).not.toEqual([])
}, 90_000)
