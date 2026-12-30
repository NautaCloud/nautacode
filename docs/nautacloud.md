# NautaCloud AI as a provider / NautaCloud AI como proveedor

Status (2026-12-29): **verified against the real service on macOS arm64**, with a build from `dev`. Included from `0.1.0-rc.2`. Linux and Windows have not been run against it.

Estado (2026-12-29): **verificado contra el servicio real en macOS arm64**, con un binario compilado desde `dev`. Incluido desde `0.1.0-rc.2`. No se ha probado en Linux ni Windows.

AI is paid apart from the NautaCloud plans and needs account approval: see <https://docs.nautacloud.net/ai>. AI se paga aparte de los planes de NautaCloud y requiere que aprueben tu cuenta.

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

The service advertises a 1,000,000-token context. NautaCode keeps 128,000, which also bounds what one call can spend. El servicio anuncia 1.000.000 tokens de contexto; NautaCode deja 128.000, lo que ademas limita lo que puede gastar una llamada.

## Errors and costs / Errores y costos

Read from the service's source code on 2026-12-29 and tested against a local fake. Leido del codigo del servicio y probado contra un servidor falso.

| Response / Respuesta | NautaCode |
|---|---|
| 401 `invalid_api_key` | Stops. Check the key / Se detiene. Revisa la clave |
| 402 `permission_required`, `subscription_required` | Stops / Se detiene |
| 429 `credits_exhausted` | Stops, no retry / Se detiene, sin reintentar |
| 429 `too_many_requests`, `model_busy` | Waits `retry-after` and retries / Espera y reintenta |
| 503 `service_paused`, 502, 504 | Retries with backoff / Reintenta con espera creciente |
| 400, 413 | Not retried as is / No se reintenta tal cual |

- `credits_exhausted` can appear **with credits left**: before each call the service reserves the worst case. Puede aparecer **con saldo**: el servicio reserva el peor caso antes de cada llamada.
- A cancelled or interrupted call may be charged. Una llamada cancelada o cortada puede cobrarse.
- The request body is limited to 2,000,000 bytes. El cuerpo de la peticion admite 2.000.000 bytes como maximo.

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
| The service's 400, 402, 413, 429, 502 and 503 bodies | Classified as above, keeping the service's message |
| Error in the middle of a stream | The call fails; keep-alive comments are ignored |
| Malformed stream | An error, not invented text |
| Connection cut in the middle of a tool call | An error, and the half-received call is **never emitted**, so it cannot run |

## Verified against the real service / Verificado contra el servicio real

2026-12-29, macOS arm64, isolated profile. En un perfil aislado.

- Chat from `run` and from the terminal UI. Conversacion desde `run` y desde la TUI.
- Agent tasks that read, edit several files and run a test. Tareas que leen, editan varios archivos y ejecutan un test.
- A key saved with `auth login`, used without the variable, then `auth logout`. Clave guardada, usada sin la variable y cerrada.
- Cancelling a response, continuing the session, and continuing after killing the process during a tool. Cancelar, continuar y retomar tras matar el proceso.
- Automatic compaction, with an artificially small context. Compactacion automatica, con un contexto reducido a proposito.
- Secret hiding, checked in the request that left the machine. Ocultar secretos, comprobado en la peticion que salio.
- An invalid key. Una clave invalida.

Rate limits, exhausted credits, a paused service and cut responses were **simulated** by a proxy in front of the real service; they were not provoked in the service. Esos fallos se **simularon** con un proxy, no se provocaron en el servicio.

## Not done / Pendiente

- A revoked key against the real service. Una clave revocada contra el servicio real.
- Browser or device sign-in (NC-002): only an API key. The service offers no other sign-in.
- Plan, model catalog and remaining credits (NC-003): the service does not let an API key read them yet. Check the balance in the dashboard.
