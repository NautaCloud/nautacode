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

**NautaCode** is a free, open-source AI coding agent for your terminal. You can explore a repository, edit files and run tests from the same place you already work.

NautaCode is an independent fork of [OpenCode](https://github.com/anomalyco/opencode) designed for developers in Cuba and anywhere connectivity is unreliable or data is expensive. The agent and its tools run on your machine. The agent asks a remote model to decide what to do next.

## What you can do with NautaCode

- **Explore a codebase.** Trace a call across files, find the tests for a function or ask the agent to explain an error.
- **Edit code.** Specify which files the agent may change and review the result with `git diff`.
- **Verify a fix.** Ask the agent to run a specific test and explain the result before making further changes.
- **Organize your work.** Keep each task in a separate session and return to it from the terminal.
- **Choose a model.** Connect a compatible remote provider and select a model you have access to.

## Getting started

### Install

NautaCode `0.1.0-rc.1` is a release candidate and is published on npm. It needs Node.js 18 or later and npm.

```sh
npm install -g @nautacloud/nautacode
nautacode --version
nautacode
```

The command is `nautacode`. npm downloads the program for your platform (about 57 to 73 MB, see [docs/size.md](docs/size.md)); if the download is cut, run the command again. For a machine without internet, see [docs/install-offline.md](docs/install-offline.md). NautaCode does not check for updates by itself ([docs/updates.md](docs/updates.md)).

What was run against the published packages: the install, `nautacode --version`, `nautacode doctor` and the Spanish `--help` on macOS arm64 (Apple silicon). Linux x64 and Windows x64 were installed and run in the release's CI tests. The other platforms (macOS Intel, Linux arm64, musl, Windows arm64 and the `-baseline` builds) are published but were not run; if one fails to start, open an issue with the output of `nautacode doctor`.

### Run it from the source code

Use this path if you want to contribute. You’ll need Git, the Bun version specified in the `packageManager` field of [package.json](package.json) and a connection to download dependencies.

> [!IMPORTANT]
> If you also use OpenCode, run NautaCode under a separate user account. The two programs may share configuration and storage paths.

### Open a project

From the root of your NautaCode checkout, install dependencies and open the project in the terminal.

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production
bun run dev "$PWD"
```

`--depth 1` skips the Git history (about 27 MB instead of 1 GB) and `--production` skips development tools, which leaves about 380 MB of dependencies instead of 1.2 GB. Drop `--production` only if you plan to contribute code.

To work on another project, run `bun run dev "/absolute/path/to/project"` from the NautaCode directory.

### Your first session

1. Type `/connect` in NautaCode and follow your provider’s instructions.
2. Use `/models` to select a model.
3. Describe the task and set boundaries for the agent. If you opened the NautaCode repository, try this request.

   > Trace `bun run dev` from package.json to the terminal interface. List the files involved and explain what each one does. Leave all files unchanged.

4. Review permission requests before approving them. If you ask for edits, check the changed files and test results.

Use `/new` to start another task, `/sessions` to open a saved conversation and `/help` to see the available commands.

## Connectivity, privacy and costs

Files and session history stay on your machine. Your provider receives your request and may also receive code snippets and command output. Keep credentials and sensitive data out of the conversation. To limit data usage, name the relevant files or tests and ask for only the log lines that explain the failure.

**If you lose connectivity**, you can keep editing files yourself. The agent needs a connection for new model responses. Before repeating an operation, check which changes were saved and whether the last command finished, especially if it could affect an external service.

NautaCode requires no subscription. Your provider may charge for model requests, including retries.

## Community and license

We welcome contributions in English and Spanish. See the [contributing guide](CONTRIBUTING.md) to get involved or the [security policy](SECURITY.md) to report a vulnerability.

NautaCode is distributed under the [MIT license](LICENSE) and retains OpenCode’s original copyright notices.
