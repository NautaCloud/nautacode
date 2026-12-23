<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/anomalyco/opencode"><img src="assets/branding/fork.svg" alt="Fork of OpenCode"></a>
  <a href="package.json"><img src="assets/branding/bun.svg" alt="Bun"></a>
  <a href="packages/cli"><img src="assets/branding/cli.svg" alt="CLI / TUI"></a>
  <a href="packages/cli/src/index.ts"><img src="assets/branding/language.svg" alt="TypeScript"></a>
  <a href="README.es.md"><img src="assets/branding/docs.svg" alt="English and Spanish documentation"></a>
  <a href="LICENSE"><img src="assets/branding/license.svg" alt="License MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="CONTRIBUTING.md">Contribute</a>
</p>

**An AI coding agent for your terminal, built to keep going when the connection doesn't.**

NautaCode reads your repository, edits files and runs tests from the terminal. The agent loop and every tool run on your machine; only the decision of what to do next comes from a remote model. It is an independent fork of [OpenCode](https://github.com/anomalyco/opencode), free and MIT-licensed, made for developers with slow internet, expensive data or power cuts. It needs no subscription: you bring a compatible remote model provider.

## Contents

[Install](#install) · [Quick start](#quick-start) · [How it works](#how-it-works) · [What it adds to OpenCode](#what-nautacode-adds-to-opencode) · [Commands](#commands) · [Privacy](#privacy-and-what-leaves-your-machine) · [Platforms](#platforms) · [Limits](#what-is-not-available) · [Documentation](#documentation) · [Contribute](#contribute)

## Install

```sh
npm install -g @nautacloud/nautacode
nautacode --version
```

- Current version: `0.1.0-rc.1`, a release candidate. Needs Node.js and npm (tested with Node.js 26; the package declares no minimum).
- npm downloads the launcher (4 KB) and one package for your platform (57 to 73 MB). If the download is cut, run the command again.
- No internet on the target machine: copy the `.tgz` files and check `SHA256SUMS` ([docs/install-offline.md](docs/install-offline.md)).
- NautaCode never checks for updates. To update, run the install command again ([docs/updates.md](docs/updates.md)).

## Quick start

```sh
cd your-project
nautacode
```

1. `/connect` and choose your model provider, then `/models` to pick a model.
2. Describe the task and its limits, for example: *"Find where the configuration is loaded and explain it. Leave all files unchanged."*
3. Review permission requests before approving. If you asked for edits, check the changed files and the test results.

`/new` starts another task, `/sessions` opens a saved one and `/help` lists the commands. If something cannot connect, run `nautacode doctor --url https://your-provider.example`. For Spanish, set `NAUTACODE_LANG=es`.

## How it works

```
 your machine                                       remote
┌──────────────────────────────────────┐         ┌──────────────┐
│ terminal UI ─ agent loop ─ tools     │ requests│ model        │
│               │              (files, │────────▶│ provider you │
│   SQLite session log         shell,  │◀────────│ configured   │
│   (data folder)              git…)   │ answers └──────────────┘
└──────────────────────────────────────┘
```

Sessions, files and tool output stay on your machine. Every step the agent takes is recorded in a local SQLite event log before it runs, which is what lets a session resume after a crash. A background server (`nautacode service`) owns the sessions; the terminal UI is a client of it. Without a connection the agent cannot decide its next step: NautaCode waits, retries and resumes, but it does not pretend to work offline ([docs/low-connectivity.md](docs/low-connectivity.md)).

## What NautaCode adds to OpenCode

Everything is optional unless marked "default". Set the variables where the server runs (`nautacode service set env NAME value`, then restart).

| Area | What it does | Setting |
|---|---|---|
| **Retries** | Up to 10 retries with 2 to 10 s waits and jitter; honors `Retry-After` (max 15 min). If the host is unreachable (DNS, no route) it keeps trying for up to 1 h (default). Never retries certificate errors. | `NAUTACODE_OFFLINE_WAIT_MINUTES` (1–1440) |
| **Double charge** | If the request may have reached the provider, the retry warns that it can be charged again. | default |
| **Durability** | SQLite event log with `synchronous=FULL`; atomic file writes (temporary file, fsync and rename); an orphaned turn is resumed on restart (max 10 times). | `NAUTACODE_DB_SYNCHRONOUS` |
| **Incomplete calls** | A tool call whose input arrived cut off is not run; one that was running when the program stopped is reported as "effects unknown" and repeating it asks for confirmation. | default |
| **Cut-off answers** | Marks the answer as cut off; optionally asks whether to retry or keep what arrived. | `NAUTACODE_ASK_ON_CUT` |
| **Connection state** | `healthy`, `degraded`, `disconnected`, `recovering` per provider, inferred from real requests (no polling); a reminder after an outage of 5 min or more, with an optional hold. | `NAUTACODE_HOLD_AFTER_MINUTES` |
| **Data** | Bytes sent and received per session, with a warning and a pause; in low-bandwidth mode tool output drops from 2,000 lines / 50 KiB to 500 / 16 KiB. | `NAUTACODE_LOW_BANDWIDTH`, `NAUTACODE_DATA_WARN_MB`, `NAUTACODE_DATA_PAUSE_MB` |
| **Cost** | Cost or token ceiling per task; asks before a request estimated above a threshold (only with known rates). | `NAUTACODE_TASK_BUDGET_USD/TOKENS`, `NAUTACODE_CONFIRM_ABOVE_USD/TOKENS` |
| **Secrets** | Hides 11 credential formats (AWS, GitHub, GitLab, npm, Slack, Google, Anthropic, OpenAI, Stripe, JWT, private keys) before sending; shows how many and of which kind. Best effort. | `NAUTACODE_REDACT_SECRETS`, `NAUTACODE_REDACT_SKIP` |
| **Diagnostics** | `nautacode doctor [--url] [--json]`: DNS, refused connection, timeout, TLS, proxy 407, 429, clock and disk. Supports `HTTP(S)_PROXY`, `NO_PROXY` and `NODE_EXTRA_CA_CERTS`. | |
| **Privacy** | No telemetry and no update checks; the model catalog is only downloaded if you enable it; a test fails if the CLI contacts an unexpected host. | `NAUTACODE_ENABLE_MODELS_FETCH` |
| **Power** | Low-power mode with less animation and a lower refresh rate. | `NAUTACODE_LOW_POWER` |
| **Spanish** | Interface (~900 texts) and the help of every command. | `NAUTACODE_LANG=es` |
| **Distribution** | Per-platform binary without bytecode (57–73 MB), npm packages with provenance, SHA-256 sums and offline install from the `.tgz` files. | |

The safety questions (repeating a command, an expensive request, the data pause, a retry after a cut) are not answered by `--auto` or a blanket `allow`. Details of each feature are in [docs/](docs/).

## Commands

| Command | Use |
|---|---|
| `nautacode [directory]` | Open the terminal UI (`-c` continue the last session, `-s <id>` a given session, `-p` a prompt, `--auto` approve permissions that are not denied) |
| `nautacode run "message"` | One message without the full UI |
| `nautacode doctor` | Diagnose connection, proxy, certificate, clock, disk and permissions |
| `nautacode models` | List available models |
| `nautacode session` | List, export, import and delete sessions |
| `nautacode service` | Status, start, stop, restart and configure the background server |
| `nautacode mcp`, `plugin` | Manage MCP servers and plugins |
| `nautacode stats` | Usage statistics |

`nautacode --help` and `nautacode <command> --help` print the full options.

## Privacy and what leaves your machine

By default the only traffic is the request to the provider you configure, and it carries your prompt plus what the agent reads or runs (code snippets, command output). MCP servers, web fetch and plugins only contact hosts you set up or ask for. Requests identify the program (`nautacode/<channel>/<version>`) and a random session id; they no longer name OpenCode. The complete list is in [docs/outbound-traffic.md](docs/outbound-traffic.md). Keep credentials out of the conversation, or turn on secret hiding. NautaCode is free; your provider may charge for model requests, including retries.

NautaCode has its own command, configuration and storage and can live next to OpenCode. If you use both, a separate user account is the safest setup.

## Platforms

| Platform | Status |
|---|---|
| macOS arm64 | Installed from npm and run (`--version`, `doctor`, Spanish `--help`) |
| Linux x64, Windows x64 | Installed and run in the release's CI tests |
| macOS Intel, Linux arm64, musl, Windows arm64, `-baseline` builds | Published, **not run**. If one fails to start, open an issue with the output of `nautacode doctor` |

The files are checked with SHA-256 sums but are not code-signed, so macOS Gatekeeper or Windows SmartScreen may warn on first run.

## What is not available

- **NautaCloud AI** as a provider: the API is still in development ([docs/nautacloud.md](docs/nautacloud.md)). NautaCode works with compatible remote providers today.
- Resuming a model response from where it was cut: a cut answer is requested again and may be charged again ([docs/interrupted-responses.md](docs/interrupted-responses.md)).
- Running tools offline without the model ([docs/offline-batch.md](docs/offline-batch.md)) and self-update ([docs/updates.md](docs/updates.md)).
- A complete translation: model output, provider messages and the `mini` interface stay in English ([docs/language.md](docs/language.md)).

## Documentation

[Unreliable connections](docs/low-connectivity.md) ([en español](docs/es/conexion-inestable.md)) · [Retries](docs/retries.md) · [Offline wait](docs/offline-queue.md) · [Data meter](docs/transfer.md) · [Budgets](docs/budgets.md) · [Secrets](docs/secrets.md) · [Network and proxy](docs/network.md) · [Connection state](docs/connection-state.md) · [Low power](docs/low-power.md) · [Sizes](docs/size.md) · [Language](docs/language.md) · [Execution journal](docs/design/execution-journal.md) · [Roadmap](ROADMAP.md)

## Contribute

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # drop --production to run the tests
bun run dev "$PWD"
```

Needs Git and the Bun version in [package.json](package.json). Read the [contributing guide](CONTRIBUTING.md) (English and Spanish welcome) first, and the [security policy](SECURITY.md) to report a vulnerability.

## License

[MIT](LICENSE). NautaCode keeps OpenCode's original copyright notices.
