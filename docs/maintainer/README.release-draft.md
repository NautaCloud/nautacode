<!--
DRAFT — NOT THE LIVE README.

This is what README.md could look like once NC-019 ships a published package.
Do NOT copy it over README.md until every <<PLACEHOLDER>> below is replaced with
a verified value (registry ownership, real URL, real checksum, tested platforms).
Do not invent installation URLs, package names, versions or hashes.
Features marked [PLANNED] must be removed or confirmed before release.
-->

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="CONTRIBUTING.md">Contribute</a>
</p>

**NautaCode** is a free, open-source AI coding agent for your terminal. It is an independent fork of [OpenCode](https://github.com/anomalyco/opencode) designed for developers in Cuba and anywhere connectivity is unreliable or data is expensive. The agent and its tools run on your machine. A remote model decides what to do next.

## Install

Latest release: **<<VERSION>>** (<<RELEASE_DATE>>). Release notes: <<RELEASE_NOTES_URL>>.

Supported platforms (only list what was built and tested): <<macOS / Linux / Windows + architectures>>.

### Option 1: package manager

```sh
<<VERIFIED_INSTALL_COMMAND>>
```

### Option 2: download once, install offline

Download the archive for your platform from <<VERIFIED_RELEASES_URL>> using your best connection, then verify it before installing.

```sh
shasum -a 256 <<ARCHIVE_NAME>>
# Compare with the published checksum: <<CHECKSUM_URL>>
```

Keep the archive. You can reinstall or share it over USB or a local network without downloading it again.

### Check the install

```sh
nautacode --version
```

NautaCode installs as `nautacode` and uses its own configuration, cache and storage paths. It can coexist with OpenCode. NautaCode does not read or migrate OpenCode data automatically.

### Uninstall

```sh
<<VERIFIED_UNINSTALL_COMMAND>>
```

### Updates

Updates are never forced. Read the release notes before updating, since a large download can be expensive. <<Describe the real update behavior and how to disable it, only if implemented.>>

## Your first session

1. Open a terminal in your project and run `nautacode`.
2. Type `/connect` and follow your provider's instructions.
3. Use `/models` to select a model.
4. Describe the task and set boundaries for the agent. For example:

   > Find where the tests for `parseConfig` live and explain why one of them fails. Leave all files unchanged.

5. Review permission requests before approving them. If you ask for edits, check the changed files with `git diff` and the test results.

Use `/new` for another task, `/sessions` to reopen a saved conversation and `/help` to see the available commands.

## Providers and costs

NautaCode requires no subscription. You choose a compatible remote provider and select a model you have access to. Your provider may charge for model requests, including retries.

NautaCloud AI is an optional provider, paid apart from the NautaCloud plans and available after account approval. <<Include only after NC-001/NC-002 ship and availability is verified.>> Provider availability and terms depend on your location. Check your provider's terms before use. NautaCode does not help bypass provider restrictions.

## Connectivity, privacy and costs

Files and session history stay on your machine. Your provider receives your request and may also receive code snippets and command output. Keep credentials and sensitive data out of the conversation.

To limit data usage, name the relevant files or tests and ask for only the log lines that explain a failure.

**If you lose connectivity**, you can keep editing files yourself. The agent needs a connection for new model responses. Before repeating an operation, check what was saved with `git status` and `git diff`, especially if the operation could affect an external service.

Resilience features. Remove or confirm each line before release:

- Low-bandwidth mode and transfer metrics: [PLANNED] NC-012
- Safe retry and reconnection: [PLANNED] NC-006
- Offline instruction queue: [PLANNED] NC-008
- Durable execution journal and recovery after power loss: [PLANNED] NC-009, NC-010
- Spanish interface copy for connectivity and recovery: [PLANNED] NC-017

NautaCode cannot generate new model decisions without a connection and cannot guarantee recovery of an interrupted remote response unless the provider supports it.

## Build from source

For contributors. You need Git and the Bun version in the `packageManager` field of [package.json](package.json).

```sh
bun install --frozen-lockfile
bun run dev "$PWD"
```

## Community and license

We welcome contributions in English and Spanish. See the [contributing guide](CONTRIBUTING.md) and the [security policy](SECURITY.md).

NautaCode is distributed under the [MIT license](LICENSE) and retains OpenCode's original copyright notices.
