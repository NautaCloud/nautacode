import { describe, expect } from "bun:test"
import { Document, Info, type Entry } from "@opencode/schema/config"
import { Effect, Schema } from "effect"
import { Config } from "@opencode/core/config"
import { ConfigProviderPlugin } from "@opencode/core/config/plugin/provider"
import { Model } from "@opencode/core/model"
import { Plugin } from "@opencode/core/plugin"
import { PluginHost } from "@opencode/core/plugin/host"
import { Provider } from "@opencode/core/provider"
import { testEffect } from "../lib/effect"
import { PluginTestLayer } from "../plugin/fixture"

// NC-001: the built-in NautaCloud AI provider (plugin/provider/nautacloud.ts) is overridden by configuration. This pins
// the configuration documented in docs/nautacloud.md. The URL below is a placeholder.

const it = testEffect(PluginTestLayer)
const decode = Schema.decodeUnknownSync(Info)

const load = Effect.fn(function* (entries: Entry[]) {
  const plugin = yield* Plugin.Service
  const host = yield* PluginHost.make(plugin, "test")
  yield* ConfigProviderPlugin.Plugin.effect(host).pipe(Effect.provide(Config.testLayer(entries)))
})

describe("NautaCloud AI as an OpenAI-compatible provider", () => {
  it.effect("takes the base URL, key and model from configuration", () =>
    Effect.gen(function* () {
      const models = yield* Model.Service
      const providers = yield* Provider.Service
      yield* load([
        new Document({
          type: "document",
          info: decode({
            providers: {
              nautacloud: {
                name: "NautaCloud AI",
                package: "@opencode/ai/providers/openai-compatible",
                settings: { baseURL: "https://api.nautacloud.example/v1", apiKey: "fixture-key" },
                models: {
                  ergo: {
                    name: "Ergo",
                    capabilities: { tools: true, input: ["text"], output: ["text"] },
                    limit: { context: 128000, output: 32000 },
                  },
                },
              },
            },
          }),
        }),
      ])
      const model = yield* models.get(Provider.ID.make("nautacloud"), Model.ID.make("ergo"))
      expect(model).toBeDefined()
      expect(model?.providerID).toBe(Provider.ID.make("nautacloud"))
      const provider = yield* providers.get(Provider.ID.make("nautacloud"))
      expect(provider?.name).toBe("NautaCloud AI")
      expect(provider?.settings?.baseURL).toBe("https://api.nautacloud.example/v1")
      expect(model?.limit).toEqual({ context: 128000, output: 32000 })
      // Only the listed model exists.
      expect(yield* models.get(Provider.ID.make("nautacloud"), Model.ID.make("not-configured"))).toBeUndefined()
    }),
  )
})
