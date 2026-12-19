import { Effect } from "effect"
import { randomUUID } from "node:crypto"
import { access, rm, statfs, writeFile } from "node:fs/promises"
import path from "node:path"
import { EOL } from "node:os"
import { Global } from "@opencode/util/global"
import { Commands } from "../commands"
import { Runtime } from "../../framework/runtime"
import { detectLang, exitCode, render, run, type Deps } from "../../doctor"

const exists = (target: string) =>
  access(target).then(
    () => true,
    () => false,
  )

/** Free space of the closest existing ancestor, so a data directory that does not exist yet can still be measured. */
async function freeBytes(target: string) {
  let current = target
  while (!(await exists(current))) {
    const parent = path.dirname(current)
    if (parent === current) return undefined
    current = parent
  }
  const stats = await statfs(current)
  return Number(stats.bavail) * Number(stats.bsize)
}

async function probeWrite(dir: string) {
  const file = path.join(dir, `.nautacode-doctor-${randomUUID()}`)
  try {
    await writeFile(file, "")
  } finally {
    await rm(file, { force: true })
  }
}

const deps: Deps = {
  env: process.env,
  now: () => Date.now(),
  exists,
  probeWrite,
  freeBytes,
  fetch: (url, init) => fetch(url, { ...init, redirect: "manual" }),
}

export default Runtime.handler(
  Commands.commands.doctor,
  Effect.fn("cli.doctor")(function* (input) {
    const global = yield* Global.Service
    const results = yield* Effect.promise(() =>
      run({
        paths: { config: global.config, data: global.data, cache: global.cache, state: global.state },
        dataDir: global.data,
        urls: input.url,
        deps,
      }),
    )
    process.stdout.write((input.json ? JSON.stringify(results, null, 2) : render(results, detectLang(process.env))) + EOL)
    process.exitCode = exitCode(results)
  }),
)
