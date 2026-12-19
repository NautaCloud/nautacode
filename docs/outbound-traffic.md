# Outbound network traffic / Trafico de red saliente

What NautaCode can send over the network, by source. This is the result of reading the code (a static scan of `packages/{core,cli,server,tui,util,plugin}/src` for hosts, plus reading the call sites) on 2026-12-19. It is **not** a packet capture and it is **not exhaustive**: a hostname built at runtime would not appear in a scan. Treat "default" below as "default in the code today".

Lo que NautaCode puede enviar por la red, por origen. Es el resultado de leer el codigo (un escaneo estatico de hosts y la lectura de los puntos de llamada) el 2026-12-19. **No** es una captura de paquetes y **no** es exhaustivo.

## Sent by default / Se envia por defecto

| What | To | Notes |
|---|---|---|
| Model requests (your prompts, file contents the agent reads) | The provider you configured | This is the product. Nothing else carries your code. |
| MCP, web fetch, plugins | Hosts you configure, or the page you ask the agent to fetch | Only when you set them up or ask. Plugins installed from npm contact `registry.npmjs.org`. |

## Not sent by default / No se envia por defecto

| What | Status |
|---|---|
| **Update checks** to `opencode.ai` and `formulae.brew.sh`, and the installer at `opencode.ai/v2/install` | **Disabled.** The inherited updater queried OpenCode's update service every 10 minutes in release builds (unless autoupdate was disabled), which would report OpenCode releases as updates. The production updater is now inert until NautaCode has a verified channel (NC-019, NC-023). Covered by `packages/cli/test/updater-disabled.test.ts`. |
| **Model catalog refresh** from `models.opencode.ai` | **Opt-in.** Only when `NAUTACODE_ENABLE_MODELS_FETCH` is truthy; otherwise the bundled snapshot is used, so it works offline. |
| **Telemetry / analytics** | None found in the scanned code. The OpenTelemetry exporter is only used when you set `OTEL_EXPORTER_OTLP_ENDPOINT` yourself. |
| **OpenCode free models** | Hidden unless you opt back in (`OPENCODE_DISABLE_FREE_MODELS` defaults to `true`). |

## Known remaining references to OpenCode's hosts / Referencias pendientes

These are not background traffic, but they identify OpenCode's infrastructure and should be replaced or removed. They are tracked in a follow-up issue.

- **MCP OAuth** uses `https://opencode.ai/oauth/opencode/client.json` as its client metadata document, so a remote MCP server doing OAuth discovery would fetch OpenCode's file. This happens only when you sign in to an MCP server with OAuth.
- **OpenRouter requests** carry `HTTP-Referer: https://opencode.ai/` and `X-Title: opencode`.
- **Web fetch** sends a `User-Agent` that names `OpenCode-User/1.0` and `opencode.ai`.
- **OpenCode Console** sign-in defaults to `https://opencode.ai/console` (only used if you sign in to that provider).

## How to check it yourself / Como verificarlo

```bash
nautacode doctor                       # local checks, makes no network request
nautacode doctor --url https://your-provider.example
```

To see real traffic, run NautaCode through a local proxy you control (`HTTPS_PROXY`, see `docs/network.md`) and read its log. A test that fails on unexpected hosts in a full session is still to do; this document does not replace it.

Para ver el trafico real, ejecuta NautaCode a traves de un proxy local tuyo (`HTTPS_PROXY`, ver `docs/network.md`) y lee su registro. Falta una prueba que falle ante hosts inesperados en una sesion completa.
