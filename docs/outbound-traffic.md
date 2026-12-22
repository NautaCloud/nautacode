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

## What every model request carries / Lo que lleva cada solicitud al modelo

Besides your prompt, each request to a provider sends these headers (from `packages/core/src/session/model-request.ts`):

| Header | Value | Why |
|---|---|---|
| `User-Agent` | `nautacode/<channel>/<version>/<client>` | Identifies the program and its version |
| `x-nautacode-session-id`, `x-nautacode-session`, `X-Session-Id`, `x-session-affinity` | A random session id (the parent's id for a subagent) | Lets providers that support it route a conversation to the same cache |
| `x-nautacode-parent-session-id`, `x-parent-session-id` | The parent session id, only for subagents | Same |
| `x-nautacode-client` | The client name (`cli`) | Identifies the front end |

The **project id** that earlier builds also sent (`x-opencode-project`) was removed: it identifies your repository and no provider needs it. Before NC-042 follow-up the user agent and headers also said `opencode`; they no longer do. Other `x-opencode-*` headers remain only for services that are OpenCode's own (its console organization, its provider's feature lists) and for in-process markers of the Claude Agent provider.

## References to OpenCode's hosts / Referencias a hosts de OpenCode

Fixed in NC-042 (#51): requests no longer name OpenCode.

- **MCP OAuth** registers as `NautaCode` (`client_uri` is this repository) and no longer sends OpenCode's logo or uses OpenCode's client metadata document. Client ID metadata documents (CIMD) are used only if you host one and set `NAUTACODE_MCP_CLIENT_METADATA_URL` to its HTTPS URL; otherwise NautaCode registers dynamically, or uses the `client_id` configured for the server. NautaCode hosts no such document itself.
- **OpenRouter requests** carry `HTTP-Referer: https://github.com/NautaCloud/nautacode` and `X-Title: NautaCode`.
- **Web fetch** sends a `User-Agent` naming `NautaCode-User/1.0` and this repository, and `nautacode` on the Cloudflare-challenge retry.

Still present, and only when you choose that service:

- **OpenCode Console** sign-in defaults to `https://opencode.ai/console`, used only if you sign in to that provider.
- **Model catalog** from `models.opencode.ai`, off unless `NAUTACODE_ENABLE_MODELS_FETCH` is truthy (see above).

## How to check it yourself / Como verificarlo

```bash
nautacode doctor                       # local checks, makes no network request
nautacode doctor --url https://your-provider.example
```

**Automated check.** `packages/cli/test/no-unexpected-hosts.test.ts` starts the real CLI with every proxy variable pointing at a local recorder and fails if anything reaches it: `--version`, `--help` and `doctor` without a URL, and a server that starts, answers locally and then idles for 8 seconds. A control test proves the recorder does see an outgoing request, so a pass is not vacuous. What it does **not** see: raw sockets and direct DNS lookups (only traffic through the proxy-aware `fetch`), the terminal UI's own start-up (which runs the updater check, inert today, see above), and anything that only happens after you connect a provider or use a tool. It runs the real server for about 15 seconds.

To see real traffic, run NautaCode through a local proxy you control (`HTTPS_PROXY`, see `docs/network.md`) and read its log. A test that fails on unexpected hosts in a full session is still to do; this document does not replace it.

Para ver el trafico real, ejecuta NautaCode a traves de un proxy local tuyo (`HTTPS_PROXY`, ver `docs/network.md`) y lee su registro. Falta una prueba que falle ante hosts inesperados en una sesion completa.


## Resumen en español

- **Se envía por defecto:** las solicitudes al modelo (tus prompts y el contenido de los archivos que el agente lee) solo al proveedor que configuraste, y lo que tú pidas explícitamente (MCP, búsqueda web, plugins).
- **No se envía por defecto:** comprobación de actualizaciones (desactivada), actualización del catálogo de modelos (hay que activarla con `NAUTACODE_ENABLE_MODELS_FETCH`), telemetría (ninguna en el código revisado; el exportador de OpenTelemetry solo funciona si tú defines `OTEL_EXPORTER_OTLP_ENDPOINT`) y los modelos gratuitos de OpenCode (ocultos).
- **Cada solicitud lleva** un `User-Agent` `nautacode/<canal>/<versión>/<cliente>`, un identificador de sesión aleatorio y, en subagentes, el identificador de la sesión padre. El identificador de proyecto de versiones anteriores se eliminó.
- **Cómo verificarlo:** `nautacode doctor` no hace ninguna solicitud de red; la prueba `packages/cli/test/no-unexpected-hosts.test.ts` falla si el CLI real contacta un host al arrancar, al pedir ayuda o al quedarse inactivo. Para ver tráfico real, usa un proxy local tuyo (`HTTPS_PROXY`, ver [`network.md`](network.md)).
- **Límite:** es una lectura del código y no una captura de paquetes, y no cubre lo que ocurre solo después de conectar un proveedor o usar una herramienta.
