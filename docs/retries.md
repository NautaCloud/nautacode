# Retries and cost / Reintentos y costo

How NautaCode retries a failed model request, read from `packages/core/src/model-retry.ts` and `packages/core/src/session/runner/retry.ts` on 2026-12-19. The numbers are the code's defaults; there is no user setting for them yet.

Como NautaCode reintenta una solicitud fallida al modelo, leido del codigo. Los numeros son los valores por defecto del codigo; todavia no hay opcion para cambiarlos.

## Chat requests (streamed)

| Situation | Behavior |
|---|---|
| Transient failure (timeout, dropped connection, provider overload) | Up to 10 retries, exponential backoff from 2 s capped at 10 s per wait, with jitter (about 84 s in total when every attempt fails) |
| Provider sends `Retry-After` | The wait is at least that long, capped at 15 minutes |
| Host cannot be resolved or there is no route (DNS, no network) | Its own budget: retries for up to **1 hour**, waits capped at 30 s. It does not use up the general allowance |
| Timeouts | At most 3 retries, because each attempt already waited a long time |
| Certificate errors | **Never retried** (another attempt cannot fix it) |
| Authentication, quota, bad request, content filter | Not retried |
| Context too large, media too large | Not retried as-is; the runner compacts or trims first |
| Response cut after output started | Retried only when the interruption is recoverable. A tool call whose input arrived unfinished is settled as interrupted, not run (existing runner tests, for example "Recover interrupted tool input") |

Each scheduled retry is published as a `session.retry.scheduled` event with its attempt number and time, and plugins can change or cancel it through the `session.retry` hook.

## Cost

A retry resends the request. If the provider may already have processed it (the connection dropped after the request was sent, so delivery is `ambiguous` or `accepted`), **retrying can be charged again**. NautaCode now says so in the error message of such a retry. It cannot know whether you were actually billed: that depends on the provider.

Un reintento vuelve a enviar la solicitud. Si el proveedor pudo haberla procesado (la conexion se cayo despues de enviarla), **reintentar puede cobrarse de nuevo**. NautaCode lo avisa en el mensaje del error; no puede saber si realmente se cobro, eso depende del proveedor.

## One-shot calls (titles, summaries, images)

These retry only when the provider clearly did not run the request (rate limit, overload, host unreachable), at most 3 times.

## Not implemented yet

- A setting to turn automatic retries off or to ask before each one (the `session.retry` hook can do it from a plugin).
- Using provider idempotency keys: none are sent, because no supported provider documents one.
- Persisting an interrupted attempt across a restart (NC-007).
