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

## What it adds to OpenCode

**Survives outages**
- If the link drops, it retries with growing waits and keeps trying for an hour by default.
- Saves the session on your machine and picks it up after a crash, a restart or a power cut.
- Never runs a tool call that arrived incomplete, and never repeats a command that was running without your confirmation.
- Warns you when a retry may be charged again.

**Spends less data and money**
- Data meter per session, with an optional warning and pause.
- Budget per task, and a question before an expensive request.
- Low-bandwidth mode: shorter tool output.
- Hides known credential formats before a request leaves your machine (optional).

**Tells you what is wrong**
- `nautacode doctor` tells DNS, proxy, certificate, clock and disk problems apart.

**In Spanish**
- Interface and command help: `NAUTACODE_LANG=es`.

**Quiet and light**
- No telemetry and no update checks: it only talks to the provider you configure.
- Lives next to OpenCode: its own command, configuration and data.
- 57 to 73 MB download per platform, and installable without internet.

## First steps

1. Run `nautacode` in your project folder.
2. `/connect` to choose your provider and `/models` for the model.
3. Describe the task and review permission requests before approving.

It works with compatible remote providers. NautaCloud AI is not available yet.

## More

[Unreliable-connection guide](docs/low-connectivity.md) ([en español](docs/es/conexion-inestable.md)) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · MIT license, with OpenCode's copyright notices.
