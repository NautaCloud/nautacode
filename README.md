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

It works with compatible remote providers. NautaCloud AI support is included but experimental: the service has not been verified yet ([details](docs/nautacloud.md)).

## Setup for a bad connection

An example profile for expensive data; the numbers are illustrative, adjust them to your case. Every variable is optional and is set where the server runs (`nautacode service set env NAME value`, then `nautacode service restart`).

```sh
NAUTACODE_LOW_BANDWIDTH=1        # data meter and shorter tool output
NAUTACODE_DATA_WARN_MB=20        # warns past 20 MB in a session
NAUTACODE_DATA_PAUSE_MB=50       # asks before continuing past 50 MB
NAUTACODE_TASK_BUDGET_USD=2      # stops asking the model at 2 USD per task
NAUTACODE_CONFIRM_ABOVE_USD=0.5  # asks before a request estimated above 0.5 USD
NAUTACODE_REDACT_SECRETS=1       # hides known credentials before sending
NAUTACODE_LOW_POWER=1            # less animation and refresh
```

## Useful commands

| Command | Use |
|---|---|
| `nautacode doctor --url <provider>` | Find out why it cannot connect: DNS, proxy, certificate, clock, disk |
| `nautacode -c` | Continue the last session |
| `nautacode run "message"` | One message without the full UI |
| `nautacode session list` | See your saved sessions |
| `nautacode models` | See the available models |
| `nautacode service status` | See the background server |

## FAQ

**How much does it cost?** NautaCode is free and needs no subscription. Your model provider may charge for requests, retries included.

**Which providers work?** The compatible remote ones supported by the provider layer inherited from OpenCode. NautaCloud AI is experimental until it is verified against the real service.

**Does it work offline?** The agent needs the model to decide each step, so no. What NautaCode does is wait, retry and resume the session when the connection returns, without losing what you had.

**Do I lose my work in a power cut?** Files the agent writes are written atomically and the session is saved on disk. A command that was running is not repeated without your permission, because nobody knows whether it finished.

**What leaves my machine?** Your message and what the agent reads or runs, only to the provider you configured. No telemetry. Full list in [docs/outbound-traffic.md](docs/outbound-traffic.md).

**How is it different from OpenCode?** It is a fork with the same agent, plus what is listed above: retries and recovery made for bad connections, data and spending control, secret hiding, diagnostics and Spanish.

**Can I use it next to OpenCode?** Yes: it has its own command, configuration and data. To be safe, use a separate user account.

**What if it fails on my platform?** Open an issue with the output of `nautacode doctor`. Which platforms were run is in the Install section.

## Still to do

- NautaCloud AI verified against the real service, plus plan and credits ([docs/nautacloud.md](docs/nautacloud.md)).
- A complete Spanish translation: model output, provider messages and the `mini` interface are still missing ([docs/language.md](docs/language.md)).
- Running and fixing the platforms that are published but were not run.

Roadmap: [ROADMAP.md](ROADMAP.md).

## Contribute

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # drop --production to run the tests
bun run dev "$PWD"
```

Needs Git and the Bun version in [package.json](package.json). Read the [contributing guide](CONTRIBUTING.md) (English and Spanish welcome).

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · MIT license, with OpenCode's copyright notices.
