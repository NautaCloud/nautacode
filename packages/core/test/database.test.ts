import { describe, expect, test } from "bun:test"
import { chmod, stat, writeFile } from "node:fs/promises"
import path from "path"
import { Context, Effect, Layer } from "effect"
import { Database } from "@opencode/core/database/database"
import { sql } from "drizzle-orm"
import { Global } from "@opencode/util/global"
import { tmpdir } from "./fixture/tmpdir"

// Read while the connection is open: SQLite may remove the sidecars on close.
const openModes = (filename: string) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* Layer.build(Database.layer({ path: filename }))
      return yield* Effect.promise(() =>
        Promise.all(["", "-wal", "-shm"].map(async (suffix) => (await stat(filename + suffix)).mode & 0o777)),
      )
    }).pipe(Effect.scoped, Effect.provideService(Global.Service, Global.make({ data: path.dirname(filename) }))),
  )

describe.skipIf(process.platform === "win32")("Database file permissions", () => {
  test("creates the database and sidecars readable only by the owner", async () => {
    await using tmp = await tmpdir()

    expect(await openModes(path.join(tmp.path, "opencode.db"))).toEqual([0o600, 0o600, 0o600])
  })

  test("tightens an existing database and sidecars", async () => {
    await using tmp = await tmpdir()
    const filename = path.join(tmp.path, "opencode.db")
    await Promise.all(
      ["", "-wal", "-shm"].map(async (suffix) => {
        await writeFile(filename + suffix, "")
        await chmod(filename + suffix, 0o644)
      }),
    )

    expect(await openModes(filename)).toEqual([0o600, 0o600, 0o600])
  })
})

describe("Database durability", () => {
  test("synchronousMode defaults to FULL and never falls back to a weaker mode", () => {
    expect(Database.synchronousMode({})).toBe("FULL")
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: "" })).toBe("FULL")
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: "garbage" })).toBe("FULL")
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: "off" })).toBe("FULL")
  })

  test("synchronousMode accepts normal and extra in any case", () => {
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: "normal" })).toBe("NORMAL")
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: " Extra " })).toBe("EXTRA")
    expect(Database.synchronousMode({ NAUTACODE_DB_SYNCHRONOUS: "FULL" })).toBe("FULL")
  })

  test("a file database opens with synchronous = FULL (2) and WAL", async () => {
    await using tmp = await tmpdir()
    const filename = path.join(tmp.path, "nautacode.db")
    const pragmas = await Effect.runPromise(
      Effect.gen(function* () {
        const context = yield* Layer.build(Database.layer({ path: filename }))
        const { db } = Context.get(context, Database.Service)
        const synchronous = yield* db.get<{ synchronous: number }>(sql`PRAGMA synchronous`)
        const journal = yield* db.get<{ journal_mode: string }>(sql`PRAGMA journal_mode`)
        return { synchronous: synchronous?.synchronous, journal: journal?.journal_mode }
      }).pipe(Effect.scoped, Effect.provideService(Global.Service, Global.make({ data: tmp.path }))),
    )
    expect(pragmas).toEqual({ synchronous: 2, journal: "wal" })
  })
})
