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

Totals are kept in memory per process, per host and, for model requests, per session (the `x-nautacode-session-id` header every model request carries). The per-session totals (and which kinds of secret were hidden) are also saved about once a second in `transfer.json` in the state folder, so a restart continues the count of a session instead of starting from zero. Per-host totals and the process total of requests are not saved. Only the latest 500 sessions are kept, and a missing or damaged file just starts from zero. Measuring never changes a request or its response, and an error inside the counter is swallowed.

## Seeing it / Verlo

Off by default, so the screen stays quiet. Turn it on with either variable:

```bash
NAUTACODE_LOW_BANDWIDTH=1 nautacode            # shows the data line above the prompt
NAUTACODE_DATA_WARN_MB=50 nautacode            # shows it, and warns once this session passes 50 MB
```

The line reads `Data this session: ↑ 12 KB sent, ↓ 340 KB received` (Spanish: `Datos de esta sesión: ↑ 12 KB enviados, ↓ 340 KB recibidos`). Past the threshold a warning line adds `This session has moved 1.1 MB of data (your limit is 1.0 MB). This is NautaCode's own count, not your carrier's.` The numbers arrive in the server event `transfer.updated`, at most once a second per session and only while traffic flows: nothing is polled and the counter adds no network traffic.

## What the low-bandwidth profile does and does not do / Que hace el perfil

`NAUTACODE_LOW_BANDWIDTH` shows the data line and lowers the default limit on tool output to 500 lines or 16 KiB (instead of 2,000 lines or 50 KiB), for the shell and grep tools and the generic result limit; the full output is still saved locally and the model can read the rest on demand, and `tool_output.max_lines` / `max_bytes` still win when you set them. The `read` tool keeps its own bound. The other things the issue mentions were checked and need no switch: NautaCode makes no background polling or automatic downloads in its default configuration (the model catalog refresh is opt-in, the updater is inert, no language server is downloaded; see `docs/outbound-traffic.md`), and tool output is already bounded (`docs/context-and-cost.md`). Not done: compressing requests (not controlled by NautaCode), and a pause tied to the warning threshold. Pausing exists separately: `NAUTACODE_DATA_PAUSE_MB` asks before the next request once the session has moved that much (`docs/budgets.md`).

## Tests / Pruebas

- `packages/util/src/transfer.test.ts` (13): sizes, per host and session, status/headers/`url` untouched, a cut stream counts what arrived, cancelling propagates, an aborted request rejects as before, a throwing listener cannot break a request.
- `packages/core/test/transfer-model-request.test.ts`: a real model request is counted for its host and session and `received` equals the stream's byte length.
- `packages/core/test/transfer-reporter.test.ts` (4): batching by session, sessions kept apart, nothing published when nothing changed.
- `packages/tui/test/util/transfer-notice.test.ts` (9) and a render test in `app-lifecycle.test.tsx`: the line and the warning appear for this session only, in English and Spanish.

## Limits / Limites

Per-session totals are saved in `transfer.json` and survive a restart; everything else resets on exit. Traffic of shell commands, `git` and `npm` is not included. Windows and Linux were not exercised.
