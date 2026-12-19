# Fault-injection test harness / Pruebas de fallas

Reusable test helpers that stand in for a remote inference provider and for a crashing process, so resilience work (retries, recovery, offline queues) is tested without network access, paid calls or credentials. Introduced by NC-016.

Helpers para pruebas que sustituyen a un proveedor de inferencia remoto y a un proceso que se cae, para probar la resiliencia (reintentos, recuperacion, colas offline) sin red, sin llamadas pagadas y sin credenciales.

## Fake provider: `packages/ai/test/lib/fault-server.ts`

`startFaultServer(steps, { repeatLast })` starts a local HTTP server on a random port. Each request consumes the next step; when the script runs out it answers `599` so a test never silently passes on an unexpected extra request.

| Step | What the provider does |
|---|---|
| `{ type: "sse", chunks, delayMs, chunkDelayMs }` | `200 text/event-stream`, one SSE frame per chunk, optional latency |
| `... cutAfter: N` | sends N frames, then breaks the connection with no clean end |
| `... cutAfter: N, partial: true` | the cut leaves an unterminated frame (a half-received tool call) |
| `... duplicate: [i]` | frame `i` is delivered twice |
| `{ type: "status", status, headers, body }` | a complete response: 401, 429 with `Retry-After`, 503 |
| `{ type: "hang" }` | accepts the request and never answers until the client aborts |
| `{ type: "reset" }` | closes the connection with no response (after about 1 s) |

The server records every request (`method`, `path`, `headers`, `body`, and `aborted`), so a test can assert how many attempts happened and that none repeated a side effect.

```ts
import { DONE, frame, startFaultServer } from "./lib/fault-server"

const server = startFaultServer([
  { type: "status", status: 429, headers: { "retry-after": "1" } },
  { type: "sse", chunks: [frame({ text: "hi" }), DONE] },
])
// ...point the provider at server.url, run the code under test...
expect(server.requests).toHaveLength(2)
await server.stop()
```

## Crash harness: `packages/ai/test/lib/crash-process.ts`

`runUntilMarker({ cmd, marker })` starts a child process and sends `SIGKILL` the moment it prints `marker`. Use it to stop a process exactly between two steps (for example after a journal write and before the tool runs), then start a second process against the same directory and assert what recovery does.

Limit: this simulates a killed process. It does not simulate data the operating system had not yet written to disk after a real power loss.

Limite: simula un proceso terminado a la fuerza, no los datos que el sistema operativo aun no habia escrito a disco en un corte de luz real.

## Run / Ejecutar

```bash
cd packages/ai
bun test test/fault-server.test.ts
```
