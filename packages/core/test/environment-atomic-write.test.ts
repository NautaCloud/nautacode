import { describe, expect, test } from "bun:test"
import fs from "node:fs/promises"
import path from "node:path"
import { Effect } from "effect"
import { localFiles, writeAtomically } from "@opencode/core/environment/local"
import { tmpdir } from "./fixture/tmpdir"

// NC-010: a power cut or crash while a file is replaced must leave the old file or the new one, never a truncated mix.

const bytes = (text: string) => new TextEncoder().encode(text)
const read = (file: string) => fs.readFile(file, "utf8")
const leftovers = async (dir: string) => (await fs.readdir(dir)).filter((name) => name.includes(".nautacode-write-"))

describe.skipIf(process.platform === "win32")("atomic local writes", () => {
  test("creates a new file and its missing directories", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "a", "b", "new.txt")
    await Effect.runPromise(localFiles.write(file, bytes("hello")))
    expect(await read(file)).toBe("hello")
    expect(await leftovers(path.dirname(file))).toEqual([])
  })

  test("replaces an existing file completely, including with a shorter one", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "f.txt")
    await fs.writeFile(file, "a long original content")
    await Effect.runPromise(localFiles.write(file, bytes("short")))
    expect(await read(file)).toBe("short")
    expect(await leftovers(tmp.path)).toEqual([])
  })

  test("keeps the permission bits of the file it replaces", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "run.sh")
    await fs.writeFile(file, "#!/bin/sh\n")
    await fs.chmod(file, 0o755)
    await Effect.runPromise(localFiles.write(file, bytes("#!/bin/sh\necho hi\n")))
    expect((await fs.stat(file)).mode & 0o777).toBe(0o755)
    await fs.chmod(file, 0o600)
    await Effect.runPromise(localFiles.write(file, bytes("x")))
    expect((await fs.stat(file)).mode & 0o777).toBe(0o600)
  })

  test("writes through a symlink: the link stays and its target is replaced", async () => {
    await using tmp = await tmpdir()
    const target = path.join(tmp.path, "real.txt")
    const link = path.join(tmp.path, "link.txt")
    await fs.writeFile(target, "old")
    await fs.symlink(target, link)
    await Effect.runPromise(localFiles.write(link, bytes("new")))
    expect((await fs.lstat(link)).isSymbolicLink()).toBe(true)
    expect(await read(target)).toBe("new")
    expect(await leftovers(tmp.path)).toEqual([])
  })

  test("a dangling symlink still creates its target, as before", async () => {
    await using tmp = await tmpdir()
    const link = path.join(tmp.path, "dangling.txt")
    await fs.symlink(path.join(tmp.path, "missing.txt"), link)
    await Effect.runPromise(localFiles.write(link, bytes("created")))
    expect(await read(path.join(tmp.path, "missing.txt"))).toBe("created")
  })

  test("writing onto a directory fails and leaves it alone", async () => {
    await using tmp = await tmpdir()
    const dir = path.join(tmp.path, "dir")
    await fs.mkdir(dir)
    await expect(writeAtomically(dir, bytes("x"))).rejects.toThrow()
    expect((await fs.stat(dir)).isDirectory()).toBe(true)
    expect(await leftovers(tmp.path)).toEqual([])
  })

  test("a failed write removes its temporary file and keeps the original", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "keep.txt")
    await fs.writeFile(file, "original")
    // The directory is read-only for creating the temporary file, so the write must fail before touching the original.
    await fs.chmod(tmp.path, 0o500)
    try {
      await expect(writeAtomically(file, bytes("replacement"))).rejects.toThrow()
    } finally {
      await fs.chmod(tmp.path, 0o700)
    }
    expect(await read(file)).toBe("original")
    expect(await leftovers(tmp.path)).toEqual([])
  })

  test("while a large file is replaced, a reader only ever sees the old or the new content", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "big.txt")
    const oldText = "O".repeat(24 * 1024 * 1024)
    const newText = "N".repeat(24 * 1024 * 1024)
    await fs.writeFile(file, oldText)
    const seen = new Set<"old" | "new" | "partial">()
    let done = false
    const reader = (async () => {
      while (!done) {
        const text = await fs.readFile(file, "utf8").catch(() => "")
        seen.add(text === oldText ? "old" : text === newText ? "new" : "partial")
        await new Promise((resolve) => setImmediate(resolve))
      }
    })()
    for (let round = 0; round < 3; round++) {
      await writeAtomically(file, bytes(newText))
      await writeAtomically(file, bytes(oldText))
    }
    done = true
    await reader
    expect(seen.has("partial")).toBe(false)
    expect(seen.size).toBeGreaterThan(0)
  })

  test("a process killed in the middle of a large replacement leaves the old or the new file", async () => {
    await using tmp = await tmpdir()
    const file = path.join(tmp.path, "victim.txt")
    const oldText = "O".repeat(16 * 1024 * 1024)
    await fs.writeFile(file, oldText)
    const script = `
      import { writeAtomically } from ${JSON.stringify(path.resolve(import.meta.dir, "../src/environment/local.ts"))}
      const big = new TextEncoder().encode("N".repeat(200 * 1024 * 1024))
      console.log("STARTING")
      await writeAtomically(${JSON.stringify(file)}, big)
      console.log("DONE")
    `
    const child = Bun.spawn({ cmd: [process.execPath, "-e", script], stdout: "pipe", stderr: "pipe" })
    const decoder = new TextDecoder()
    let out = ""
    for await (const chunk of child.stdout) {
      out += decoder.decode(chunk)
      if (out.includes("STARTING")) {
        // Let the child get into the write, then kill it without any chance to clean up.
        await new Promise((resolve) => setTimeout(resolve, 30))
        child.kill("SIGKILL")
        break
      }
    }
    await child.exited
    const final = await read(file)
    expect(final === oldText || final === "N".repeat(200 * 1024 * 1024)).toBe(true)
  }, 60_000)
})
