# NautaCloud AI as a provider / NautaCloud AI como proveedor

Status (2026-12-29): **experimental, not verified against the real service.** NautaCode includes the provider, but `ai.nautacloud.net` did not resolve in DNS when it was added, so every check ran against a local fake. Do not treat it as available until that changes.

Estado: **experimental, sin verificar contra el servicio real.** NautaCode incluye el proveedor, pero `ai.nautacloud.net` no resolvia en DNS cuando se agrego, asi que todo se probo contra un servidor falso local. No lo des por disponible hasta que eso cambie.

NautaCloud AI is optional. NautaCode is free and works with other providers without it.

## Connect / Conectar

```bash
export NAUTACLOUD_AI_KEY=...          # or / o: nautacode auth login nautacloud
nautacode run -m nautacloud/ergo "hola"
```

In the terminal UI you can also use `/connect`. Until a key is connected or `NAUTACLOUD_AI_KEY` is set, no NautaCloud model is listed and nothing is sent to it. NautaCode keeps a background server, so the variable must be set for the process that runs it.

En la TUI tambien puedes usar `/connect`. Mientras no haya una clave conectada ni `NAUTACLOUD_AI_KEY`, no se lista ningun modelo de NautaCloud y no se le envia nada.

A key saved with `auth login` is kept in NautaCode's local database, **not encrypted**, in a file only your user can read. Remove it with `nautacode auth logout nautacloud` (outside an interactive terminal, add the account name shown by `nautacode auth list`).

La clave guardada con `auth login` queda en la base de datos local de NautaCode, **sin cifrar**, en un archivo que solo tu usuario puede leer. Se borra con `nautacode auth logout nautacloud`.

## Built-in values / Valores incluidos

| | |
|---|---|
| Provider | `nautacloud` |
| Base URL | `https://ai.nautacloud.net/v1` (OpenAI-compatible) |
| Model | `ergo` (Ergo): text in and out, tools, 128,000 context, 32,000 output |
| Prices | none / ninguno |

With no prices, a cost budget cannot see this spend; use a token budget (`docs/budgets.md`). Sin precios, un presupuesto en dolares no ve este gasto; usa uno en tokens.

## Override / Cambiar valores

Configuration wins over the built-in values, for example to point at another URL:

```jsonc
{
  "providers": {
    "nautacloud": {
      "settings": { "baseURL": "https://<another-host>/v1" }
    }
  }
}
```

## What is tested / Lo que se prueba

- `packages/core/test/plugin/provider-nautacloud.test.ts`: the built-in values, that the provider appears only with a key, and a chat request that carries `NAUTACLOUD_AI_KEY` as the bearer token.
- `packages/core/test/config/nautacloud-provider.test.ts`: configuration overrides.
- `packages/ai/test/nautacloud-contract.test.ts`: how an OpenAI-compatible provider behaves against a local fake endpoint:

| Case | Behavior verified |
|---|---|
| Complete answer | Text returned; the key is sent as `Authorization: Bearer ...` |
| Streaming | Text deltas arrive in order |
| Tool call in pieces | Assembled into one call with its JSON input |
| Rejected key (401) | Authentication failure; the key never appears in the error message |
| Throttling (429 with `Retry-After: 7`) | Rate-limit failure carrying 7000 ms |
| Service unavailable (503) | A retryable failure, not an authentication failure |
| Malformed stream | An error, not invented text |
| Connection cut in the middle of a tool call | An error, and the half-received call is **never emitted**, so it cannot run |

## Not done / Pendiente

- A run against the real endpoint. Hazlo antes de anunciarlo.
- Browser or device sign-in (NC-002): only an API key.
- Plan, model catalog and remaining credits (NC-003): they need a usage API that is not defined here.
