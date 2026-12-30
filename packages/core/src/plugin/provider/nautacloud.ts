import { define } from "@opencode/plugin/effect/plugin"
import { Integration } from "@opencode/schema/integration"
import { Model } from "@opencode/schema/model"
import { Provider } from "@opencode/schema/provider"
import { Effect } from "effect"

// NautaCloud AI, an optional remote provider, paid apart from the NautaCloud plans. It is an OpenAI-compatible endpoint. It sets
// no activation, so its models are listed only once a key is connected or NAUTACLOUD_AI_KEY is set. Configuration
// overrides every value here. No prices: NautaCloud publishes none that NautaCode could report.
const providerID = Provider.ID.make("nautacloud")
const integrationID = Integration.ID.make("nautacloud")
const modelID = Model.ID.make("ergo")
// "experimental" until the adapter has been run against the real service.
const name = "NautaCloud AI (experimental)"

export const NautaCloudPlugin = define({
  id: "opencode.provider.nautacloud",
  effect: Effect.fn(function* (ctx) {
    yield* ctx.integration.transform((integrations) => {
      integrations.update(integrationID, (integration) => (integration.name = name))
      integrations.method.update({ integrationID, method: { type: "key", label: "API key" } })
      integrations.method.update({ integrationID, method: { type: "env", names: ["NAUTACLOUD_AI_KEY"] } })
    })
    yield* ctx.provider.transform((providers) => {
      providers.update(providerID, (provider) => {
        provider.name = name
        provider.integrationID = integrationID
        provider.package = "@opencode/ai/providers/openai-compatible"
        provider.settings = { ...provider.settings, baseURL: "https://ai.nautacloud.net/v1" }
      })
      providers.models.update(providerID, modelID, (model) => {
        model.name = "Ergo"
        model.capabilities = { tools: true, input: ["text"], output: ["text"] }
        model.limit = { context: 128_000, output: 32_000 }
      })
    })
  }),
})
