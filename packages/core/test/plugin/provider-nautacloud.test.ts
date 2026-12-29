import { ai, Message } from "@opencode/ai"
import { Credential } from "@opencode/core/credential"
import { Integration } from "@opencode/core/integration"
import { Model } from "@opencode/core/model"
import { ModelResolver } from "@opencode/core/model-resolver"
import { Plugin } from "@opencode/core/plugin"
import { PluginHost } from "@opencode/core/plugin/host"
import { NautaCloudPlugin } from "@opencode/core/plugin/provider/nautacloud"
import { Provider } from "@opencode/core/provider"
import { expect } from "bun:test"
import { Effect } from "effect"
import { testEffect } from "../lib/effect"
import { PluginTestLayer } from "./fixture"

const it = testEffect(PluginTestLayer)
const providerID = Provider.ID.make("nautacloud")
const integrationID = Integration.ID.make("nautacloud")
const modelID = Model.ID.make("ergo")

const load = Effect.gen(function* () {
  const plugin = yield* Plugin.Service
  const host = yield* PluginHost.make(plugin, "test")
  yield* NautaCloudPlugin.effect(host)
  return {
    providers: yield* Provider.Service,
    models: yield* Model.Service,
    integrations: yield* Integration.Service,
    credentials: yield* Credential.Service,
  }
})

const available = (providers: Provider.Interface) =>
  providers.available().pipe(Effect.map((list) => list.some((provider) => provider.id === providerID)))

it.effect("describes NautaCloud AI and its Ergo model without inventing prices", () =>
  Effect.gen(function* () {
    const { providers, models, integrations } = yield* load
    yield* integrations.connection.key({ integrationID, key: "fixture-nautacloud-key" })
    const provider = yield* providers.get(providerID)
    expect(provider?.name).toBe("NautaCloud AI (experimental)")
    expect(provider?.package).toBe("@opencode/ai/providers/openai-compatible")
    expect(provider?.settings?.baseURL).toBe("https://ai.nautacloud.net/v1")
    const model = yield* models.get(providerID, modelID)
    expect(model?.name).toBe("Ergo")
    expect(model?.capabilities).toEqual({ tools: true, input: ["text"], output: ["text"] })
    expect(model?.limit).toEqual({ context: 128_000, output: 32_000 })
    expect(model?.cost).toEqual([])
  }),
)

it.effect("stays out of the available providers until a key is connected, and leaves when it is removed", () =>
  Effect.gen(function* () {
    const previous = process.env.NAUTACLOUD_AI_KEY
    delete process.env.NAUTACLOUD_AI_KEY
    yield* Effect.addFinalizer(() =>
      Effect.sync(() => {
        if (previous !== undefined) process.env.NAUTACLOUD_AI_KEY = previous
      }),
    )
    const { providers, integrations, credentials } = yield* load
    expect(yield* available(providers)).toBe(false)

    yield* integrations.connection.key({ integrationID, key: "fixture-nautacloud-key" })
    expect(yield* available(providers)).toBe(true)

    for (const credential of yield* credentials.list(integrationID)) yield* credentials.remove(credential.id)
    expect(yield* available(providers)).toBe(false)
  }),
)

it.effect("sends NAUTACLOUD_AI_KEY as the bearer token of a chat completion", () =>
  Effect.gen(function* () {
    const previous = process.env.NAUTACLOUD_AI_KEY
    process.env.NAUTACLOUD_AI_KEY = "fixture-env-key"
    const requests: { path: string; authorization: string | null; model: unknown }[] = []
    const server = Bun.serve({
      port: 0,
      async fetch(request) {
        const body = (await request.json()) as { model?: unknown }
        requests.push({
          path: new URL(request.url).pathname,
          authorization: request.headers.get("authorization"),
          model: body.model,
        })
        const chunk = (choice: object) => `data: ${JSON.stringify({ choices: [choice] })}\n\n`
        return new Response(
          chunk({ delta: { content: "hola" } }) + chunk({ delta: {}, finish_reason: "stop" }) + "data: [DONE]\n\n",
          { headers: { "content-type": "text/event-stream" } },
        )
      },
    })
    yield* Effect.addFinalizer(() =>
      Effect.promise(async () => {
        await server.stop(true)
        if (previous === undefined) delete process.env.NAUTACLOUD_AI_KEY
        else process.env.NAUTACLOUD_AI_KEY = previous
      }),
    )
    const { providers, models, integrations } = yield* load
    // Stands in for the user's configuration, which may replace the base URL.
    yield* providers.transform((editor) =>
      editor.update(providerID, (provider) => {
        provider.settings = { ...provider.settings, baseURL: `${server.url.origin}/v1` }
      }),
    )
    const connection = yield* integrations.connection.active(integrationID)
    expect(connection).toEqual({ type: "env", name: "NAUTACLOUD_AI_KEY" })
    const model = yield* models.get(providerID, modelID)
    const credential = yield* integrations.connection.resolve(connection!)
    const resolved = yield* ModelResolver.fromCatalogModel(model!, credential)
    const response = yield* Effect.promise(() => ai.generate({ model: resolved, prompt: "hi" }))
    expect(Message.text(response.message)).toBe("hola")
    expect(requests).toEqual([{ path: "/v1/chat/completions", authorization: "Bearer fixture-env-key", model: "ergo" }])
  }),
)
