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

**NautaCode** is a free, open-source AI coding agent for your terminal. **Built to keep going.**

It explores a repository, edits files and runs tests from the same place you already work. The agent and its tools run on your machine; only the decision of what to do next comes from a remote model. NautaCode is an independent fork of [OpenCode](https://github.com/anomalyco/opencode), made for developers in Cuba and anywhere the connection is unreliable, data is expensive or the power goes out.

## Install

NautaCode `0.1.0-rc.1` is a release candidate, published on npm. You need Node.js and npm (the package declares no minimum version; it was tested with Node.js 26).

```sh
npm install -g @nautacloud/nautacode
nautacode --version
nautacode
```

npm downloads the program for your platform (57 to 73 MB, [docs/size.md](docs/size.md)). If the download is cut, run the command again. With no internet on the target machine, use [docs/install-offline.md](docs/install-offline.md). NautaCode never checks for updates on its own; to update, run the install command again ([docs/updates.md](docs/updates.md)).

| Platform | Status |
|---|---|
| macOS arm64 | Installed from npm and run (`--version`, `doctor`, Spanish `--help`) |
| Linux x64, Windows x64 | Installed and run in the release's CI tests |
| macOS Intel, Linux arm64, musl, Windows arm64, `-baseline` builds | Published, **not run**. If one fails to start, open an issue with the output of `nautacode doctor` |

The files are checked with SHA-256 sums but are not code-signed, so macOS Gatekeeper or Windows SmartScreen may warn on first run.

## Your first session

1. Run `nautacode` in the folder of your project.
2. Type `/connect` and follow your provider's instructions, then `/models` to pick a model. NautaCode works with compatible remote providers; **NautaCloud AI is not available yet** ([docs/nautacloud.md](docs/nautacloud.md)).
3. Describe the task and set boundaries. For example:

   > Find where the configuration is loaded and explain it. Leave all files unchanged.

4. Review permission requests before approving them. If you ask for edits, check the changed files and the test results.

Use `/new` to start another task, `/sessions` to open a saved conversation and `/help` to see the commands. Run `nautacode doctor --url https://your-provider.example` if something cannot connect.

## Made for a bad connection

The model runs remotely, so without a connection the agent cannot decide its next step. What NautaCode does so that an outage costs you as little as possible:

- **Keeps going when the link drops.** Failed requests are retried with backoff, and while the provider is unreachable it keeps trying for an hour by default ([docs/retries.md](docs/retries.md), [docs/offline-queue.md](docs/offline-queue.md)). Sessions are saved on your machine and resumed after a crash or restart ([docs/design/execution-journal.md](docs/design/execution-journal.md)).
- **Tells you when a retry can cost money**, and never runs a tool call that arrived incomplete. A command that was running when the program stopped is not repeated without your yes ([docs/interrupted-responses.md](docs/interrupted-responses.md)).
- **Helps you spend less data and money.** A data meter with an optional pause ([docs/transfer.md](docs/transfer.md)), per-task budgets and a question before an expensive request ([docs/budgets.md](docs/budgets.md)), shorter tool output in low-bandwidth mode, and optional hiding of credentials before a request leaves your machine ([docs/secrets.md](docs/secrets.md)).
- **Diagnoses the network.** `nautacode doctor` tells DNS, proxy, certificate, clock and disk problems apart ([docs/network.md](docs/network.md)).
- **Speaks Spanish.** Set `NAUTACODE_LANG=es` for the interface and the command help ([docs/language.md](docs/language.md)).
- **Stays quiet.** No telemetry and no update checks; the only traffic is to the provider you configure ([docs/outbound-traffic.md](docs/outbound-traffic.md)).

The full guide is [docs/low-connectivity.md](docs/low-connectivity.md) ([en español](docs/es/conexion-inestable.md)). It also lists what is **not** available: resuming a cut model response, running tools offline without the model, and a complete NautaCloud AI integration.

## Privacy and costs

Files and session history stay on your machine. Your provider receives your requests and may also receive code snippets and command output; keep credentials out of the conversation. NautaCode needs no subscription, and your provider may charge for model requests, including retries.

NautaCode is meant to live next to OpenCode: it has its own command, configuration and storage. If you also use OpenCode, run NautaCode under a separate user account to be safe.

## Contribute

To work on the code you need Git and the Bun version in the `packageManager` field of [package.json](package.json).

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # drop --production to run the tests
bun run dev "$PWD"
```

`--depth 1` skips the history (27 MB instead of 1 GB) and `--production` skips development tools (380 MB instead of 1.2 GB). Read the [contributing guide](CONTRIBUTING.md) (English and Spanish welcome) and the [security policy](SECURITY.md) to report a vulnerability. Planning lives in [ROADMAP.md](ROADMAP.md) and `docs/maintainer/`.

## License

NautaCode is distributed under the [MIT license](LICENSE) and keeps OpenCode's original copyright notices.
