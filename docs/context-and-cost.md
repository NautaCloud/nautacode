# How NautaCode keeps context small, and what it tells you about cost / Contexto y costo

Audit of what exists today for context selection (NC-013), tool output size (NC-014) and token accounting and caching (NC-015), read from the code on 2026-12-19. Everything in the tables is implemented; the last section lists what is not. Numbers are the code's defaults.

Auditoria de lo que existe hoy para seleccionar contexto, acotar salidas de herramientas y contar tokens y cache.

## Context selection / Seleccion de contexto

NautaCode does not index the repository and does not send files on its own: the model asks for what it needs with local tools, so only what it reads goes to the provider.

| Tool | Default bound | Source |
|---|---|---|
| `read` | up to **2,000** lines per call (a line or directory entry count; capped at 2,000) | `core/src/tool/plugin/read.ts` |
| `grep` | **100** matching lines | `FileSystem.DEFAULT_SEARCH_LIMIT` in `core/src/filesystem.ts` |
| `glob` | **100** files | same |
| any tool result | **2,000 lines or 50 KiB**, whichever comes first | `ToolOutput.MAX_LINES`, `MAX_BYTES` in `core/src/tool-output.ts` |

No remote index, embedding model or vector database is used, as the constraints require (search is local ripgrep and file reads).

## Tool output size / Tamano de las salidas

- **Limit and full copy.** A result over the limit is cut and the model sees `[showing lines 1-N of M; full output saved to <path>]`. The full text is written to `tool-output/` in the data directory and kept 7 days, so nothing is lost and the model can read the rest on demand. The limit is configurable with `tool_output.max_lines` and `tool_output.max_bytes` in the configuration.
- **Shell commands keep both ends.** The shell tool cuts the middle, not the end: it keeps the start, the end and a marker `[lines X-Y of Z cut (N KB); full output saved to ...]`, with the same limits, and **the exit code is a separate item that is always kept** (test: `core/test/tool-shell.test.ts`, "Exit code: 3" after a truncated output). Compiler and test failures usually show up at the end, which is why this matters.
- A result over **64 MiB** is capped by the shell capture before it ever reaches that limit.

## Conversation size / Tamano de la conversacion

Compaction summarizes older turns when the context nears the model's limit. It is on by default (`auto: true`), keeps the last **15,000** tokens verbatim and can prepare the summary in the background so it can be swapped in without waiting (`core/src/session/compaction.ts`). A compaction is itself a model request, so it costs tokens and needs the connection like any other.

## Caching and token accounting / Cache y conteo de tokens

- Every request carries a stable session affinity id (`x-session-affinity`, `X-Session-Id`) so providers that cache by session can route a conversation to the same cache. Provider-specific cache controls (`CacheHint` on message parts, request-level TTL) are applied by `packages/ai/src/cache-policy.ts`, only where the provider's route declares support.
- Usage is recorded per message and per session: input, output, reasoning and cache read/write tokens, and cost when the provider supplies rates (`session.usage.updated`, `session.usage.recorded`). Nothing is invented: when a provider reports no usage, there is none to show.
- The terminal UI warns when cache reuse drops between two turns of the same model (`cacheReuseDrop` in `tui/src/routes/session/rows.ts`).

## Not implemented / No implementado

- A lower output limit for the `read` tool in low-bandwidth use. The shell, grep and generic result limits do drop with `NAUTACODE_LOW_BANDWIDTH` (500 lines, 16 KiB), see `docs/transfer.md`.
- Measuring the quality effect of the limits on real tasks (the issue asks for a comparative baseline on representative repositories; none was made).
- Dropping or summarizing old tool outputs without a model call (compaction needs one).
- A cost estimate before a long task (NC-025) and a budget (NC-004): usage is shown after the fact only.
- Payload sizes per request: see `docs/transfer.md` for the byte counter.
