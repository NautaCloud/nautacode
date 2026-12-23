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

It reads your repository, edits files and runs tests. The agent and its tools run on your machine; only the model is remote. An independent fork of [OpenCode](https://github.com/anomalyco/opencode), free and MIT-licensed.

## Install

```sh
npm install -g @nautacloud/nautacode
nautacode
```

Version `0.1.0-rc.1` (release candidate). Needs Node.js and npm. Tested on macOS arm64; Linux x64 and Windows x64 in CI; the other platforms are published but were not run. No internet: [docs/install-offline.md](docs/install-offline.md).

## What is its own

- **Safe retries:** growing waits, up to 1 h when there is no network, and a warning when a retry may be charged twice.
- **Sessions that survive:** saved in SQLite and resumed after a crash or a power cut.
- **Nothing half-done:** an incomplete tool call is not run, and a command that was running when it stopped is not repeated without your permission.
- **Data and spending control:** data meter with a pause, a ceiling per task and a question before an expensive request.
- **Hides secrets** (11 formats) before sending. Optional.
- **`nautacode doctor`:** diagnoses DNS, proxy, certificate, clock and disk.
- **In Spanish:** `NAUTACODE_LANG=es`.
- **No telemetry** and no update checks.

Each feature, with its settings, is in [docs/](docs/).

## Get started

1. Run `nautacode` in your project folder.
2. `/connect` to choose the provider and `/models` for the model.
3. Describe the task and review permission requests before approving.

It works with compatible remote providers. NautaCloud AI is not available yet.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · MIT license, with OpenCode's copyright notices.
