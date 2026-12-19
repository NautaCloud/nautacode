# Data transfer measurement / Medicion de datos transferidos

NautaCode counts the payload it sends to and receives from remote hosts (NC-012, NC-024), so you can see how much of a limited data plan a session uses. The counter is in `packages/util/src/transfer.ts` and sits in the single `fetch` that every model, MCP and sign-in request passes through.

NautaCode cuenta la carga que envia y recibe de hosts remotos, para que veas cuanto de un plan de datos limitado usa una sesion.

## What is counted and what is not / Que se cuenta y que no

| Counted | Not counted |
|---|---|
| Request **body** bytes (`sent`) when the size is known: text, buffers, blobs, URL parameters | Headers, TLS handshake, TCP and HTTP framing |
| Response **body** bytes as they reach the program (`received`), including the part of a response that was cut short | Compression: bytes are counted **after** the runtime decompresses them, so the wire size is usually smaller |
| Number of requests, including failed ones | Traffic of other programs, and of processes NautaCode starts (shell commands, `git`, `npm`) |
| `unmeasured`: requests whose body is a stream or form data, whose size is not known up front (their bytes are **not** in `sent`) | Anything the operating system or a proxy adds |

**These are not the bytes on the wire and not what a carrier bills.** Use them to compare one task with another, not to reconcile a bill.

Totals are kept in memory per process, per host and, for model requests, per session (the `x-nautacode-session-id` header every model request carries). They reset when the process ends. Measuring never changes a request or its response, and an error inside the counter is swallowed.

## What exists today / Lo que existe hoy

- The counter and its tests: 13 tests in `packages/util/src/transfer.test.ts` (sizes, per host and session, status and headers and `url` untouched, a cut stream counts what arrived, cancelling propagates, an aborted request rejects as before, a throwing listener cannot break a request) and one end-to-end test with a real model request in `packages/core/test/transfer-model-request.test.ts`.
- No screen shows it yet and no alert exists (NC-012, NC-024 remain open for that).
