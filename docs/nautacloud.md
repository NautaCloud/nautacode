# NautaCloud AI as a provider / NautaCloud AI como proveedor

Status (2026-12-19): **not available.** NautaCloud's API contract (endpoints, authentication, models, usage and credits) is still in development, so NautaCode has no NautaCloud-specific code, no NautaCloud host, no model list and no rates. Nothing in this repository claims that NautaCloud AI works today.

Estado: **no disponible.** El contrato de la API de NautaCloud (endpoints, autenticacion, modelos, uso y creditos) sigue en desarrollo, asi que NautaCode no tiene codigo especifico de NautaCloud, ni un host, ni una lista de modelos, ni tarifas.

What exists is the part that does not depend on that contract: NautaCloud AI is expected to speak an OpenAI-compatible protocol, and NautaCode can already talk to any provider of that shape through configuration. That path is tested against a local fake.

## Configuration shape / Forma de la configuracion

This is the shape NautaCode accepts for an OpenAI-compatible provider (verified by `packages/core/test/config/nautacloud-provider.test.ts`). The id, name, URL and model below are **placeholders**; replace them with real values only once NautaCloud publishes them.

```jsonc
{
  "providers": {
    "nautacloud": {
      "name": "NautaCloud AI",
      "package": "@opencode/ai/providers/openai-compatible",
      "options": { "baseURL": "https://<host-published-by-nautacloud>/v1" },
      "models": { "<model-id-published-by-nautacloud>": { "name": "<display name>" } }
    }
  }
}
```

Only the models you list exist; NautaCode does not guess model ids or prices.

## What is tested without the real service / Lo que se prueba sin el servicio real

`packages/ai/test/nautacloud-contract.test.ts` runs a local fake endpoint (the harness from `docs/testing-faults.md`) and checks how an OpenAI-compatible provider behaves for:

| Case | Behavior verified |
|---|---|
| Complete answer | Text returned; the configured key is sent as `Authorization: Bearer ...` |
| Streaming | Text deltas arrive in order |
| Tool call in pieces | Assembled into one call with its JSON input |
| Rejected key (401) | Authentication failure; the key never appears in the error message |
| Throttling (429 with `Retry-After: 7`) | Rate-limit failure carrying 7000 ms |
| Service unavailable (503) | A retryable failure, not an authentication failure |
| Malformed stream | An error, not invented text |
| Connection cut in the middle of a tool call | An error, and the half-received call is **never emitted**, so it cannot run |

## Not done / Pendiente

- Sign-in and credential storage for NautaCloud (NC-002), plan, models and credits display (NC-003), and task budgets (NC-004) all need the real contract.
- How the key is supplied in the configuration above is not documented here, because it was not verified for this provider.
- A real-endpoint run: none was made. When the API exists, run these cases against it before announcing anything, and add its documented limits and errors.
