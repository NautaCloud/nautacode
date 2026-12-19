import { NodeServices } from "@effect/platform-node"
import { EffectFlock } from "@opencode/util/effect-flock"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { Global } from "@opencode/util/global"
import { AppProcess } from "@opencode/util/process"
import { describe, expect, spyOn } from "bun:test"
import { Effect, FileSystem, Layer, Stream } from "effect"
import { ChildProcessSpawner } from "effect/process"
import path from "node:path"
import { testEffect } from "../../core/test/lib/effect"
import { NO_VERIFIED_CHANNEL, Updater } from "../src/services/updater"

// NC-028: the shipped updater must never contact OpenCode's update service or run its installer, because that would
// report OpenCode releases as updates and could replace NautaCode with OpenCode.

const it = testEffect(NodeServices.layer)

const harness = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "nautacode-updater-disabled-" })
  const global = Global.make({
    home: path.join(root, "home"),
    data: path.join(root, "data"),
    cache: path.join(root, "cache"),
    config: path.join(root, "config"),
    state: path.join(root, "state"),
    tmp: path.join(root, "tmp"),
    bin: path.join(root, "bin"),
    log: path.join(root, "log"),
    repos: path.join(root, "repos"),
  })
  const requests: string[] = []
  const commands: string[] = []
  yield* Effect.acquireRelease(
    Effect.sync(() =>
      spyOn(globalThis, "fetch").mockImplementation(
        Object.assign(
          async (input: string | URL | Request) => {
            requests.push(input instanceof Request ? input.url : input.toString())
            return Response.json({ version: "9.9.9" })
          },
          { preconnect: fetch.preconnect },
        ),
      ),
    ),
    (spy) => Effect.sync(() => spy.mockRestore()),
  )
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
  const updater = yield* Updater.Service.pipe(
    Effect.provide(Updater.layer),
    Effect.provide(
      LayerNode.compile(EffectFlock.node, {
        replacements: [Global.node.replace(Layer.succeed(Global.Service, global))],
      }),
    ),
    Effect.provideService(Global.Service, global),
    Effect.provideService(
      AppProcess.Service,
      AppProcess.Service.of({
        ...spawner,
        run: (command) => {
          commands.push(String((command as { command?: unknown }).command))
          return Effect.die("the inert updater must not run commands")
        },
        runStream: () => Stream.die("the inert updater must not stream commands"),
      }),
    ),
  )
  return { updater, requests, commands }
})

describe("updater without a verified distribution channel", () => {
  it.live("never fetches, runs commands, or reports an update", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { updater, requests, commands } = yield* harness
        expect(yield* updater.run()).toBeUndefined()
        expect(yield* updater.check()).toEqual({ type: "unavailable", message: NO_VERIFIED_CHANNEL })
        expect(requests).toEqual([])
        expect(commands).toEqual([])
      }),
    ),
  )

  it.live("refuses to look up, apply or install a version", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const { updater, requests, commands } = yield* harness
        for (const attempt of [updater.apply("9.9.9"), updater.latest(), updater.upgrade("npm", "9.9.9")]) {
          const error = yield* Effect.flip(attempt)
          expect(error.message).toBe(NO_VERIFIED_CHANNEL)
        }
        expect(requests).toEqual([])
        expect(commands).toEqual([])
      }),
    ),
  )

  it.live("the message tells the user what to do and does not mention OpenCode", () =>
    Effect.sync(() => {
      expect(NO_VERIFIED_CHANNEL).toContain("NautaCode")
      expect(NO_VERIFIED_CHANNEL.toLowerCase()).not.toContain("opencode")
    }),
  )
})
