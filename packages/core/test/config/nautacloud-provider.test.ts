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

// NC-001: until NautaCloud's API contract exists, NautaCloud AI is configured like any OpenAI-compatible provider.
// This pins the configuration documented in docs/nautacloud.md. Ids and URLs below are placeholders for the shape,
// not real NautaCloud values.

const it = testEffect(PluginTestLayer)
const decode = Schema.decodeUnknownSync(Info)

const load = Effect.fn(function* (entries: Entry[]) {
  const plugin = yield* Plugin.Service
  const host = yield* PluginHost.make(plugin, "test")
  yield* ConfigProviderPlugin.Plugin.effect(host).pipe(Effect.provide(Config.testLayer(entries)))
})

describe("NautaCloud AI as an OpenAI-compatible provider", () => {
  it.effect("is available from configuration with a base URL and no built-in model list", () =>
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
                options: { baseURL: "https://api.nautacloud.example/v1" },
                models: { "placeholder-model": { name: "Placeholder model" } },
              },
            },
          }),
        }),
      ])
      const model = yield* models.get(Provider.ID.make("nautacloud"), Model.ID.make("placeholder-model"))
      expect(model).toBeDefined()
      expect(model?.providerID).toBe(Provider.ID.make("nautacloud"))
      const provider = yield* providers.get(Provider.ID.make("nautacloud"))
      expect(provider?.name).toBe("NautaCloud AI")
      // Nothing is invented: only the model the user configured exists.
      expect(yield* models.get(Provider.ID.make("nautacloud"), Model.ID.make("not-configured"))).toBeUndefined()
    }),
  )
})
