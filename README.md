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

NautaCode reads your repository, edits files and runs tests from the terminal. The agent and its tools run on your machine; only the decision of what to do next comes from a remote model. It is an independent fork of [OpenCode](https://github.com/anomalyco/opencode), free and MIT-licensed, for developers with slow internet, expensive data or power cuts.

## Install

```sh
npm install -g @nautacloud/nautacode
nautacode
```

Current version: `0.1.0-rc.1` (release candidate). Needs Node.js and npm. Tested on macOS arm64; Linux x64 and Windows x64 in CI. The other platforms are published but were not run (details in [docs/install-offline.md](docs/install-offline.md)).

## What NautaCode adds to OpenCode

Everything is optional unless marked "default". Set the variables where the server runs.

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

## First steps

1. Run `nautacode` in your project folder.
2. `/connect` to choose your provider and `/models` for the model.
3. Describe the task and review permission requests before approving.

It works with compatible remote providers. NautaCloud AI is not available yet.

## More

[Unreliable-connection guide](docs/low-connectivity.md) ([en español](docs/es/conexion-inestable.md)) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · MIT license, with OpenCode's copyright notices.
