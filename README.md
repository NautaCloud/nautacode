<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center"><strong>Built to keep going.</strong></p>

<p align="center">
  <a href="ROADMAP.md"><img src="assets/branding/version.svg" alt="NautaCode in development"></a>
  <a href="package.json"><img src="assets/branding/bun.svg" alt="Bun 1.4.4"></a>
  <a href="LICENSE"><img src="assets/branding/license.svg" alt="License MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="ROADMAP.md">Roadmap</a> · <a href="CONTRIBUTING.md">Contribute</a>
</p>

**NautaCode** is a free, open-source AI coding agent for your terminal. We’re building it for developers in Cuba and anywhere a dropped connection, expensive data or a power outage can interrupt a coding session.

## What works today

Ask the agent to explore a repository, propose edits and run tests with the permissions you grant. NautaCode is in early development. There’s no published release yet.

| On your machine | Over the network |
| --- | --- |
| The agent reads and edits files, runs commands and stores session history. | A remote model receives your request and the context it needs to decide what to do next. |

**If the connection drops**, you can keep working on your files. The agent needs connectivity for new model responses. Before retrying, check `git diff` and verify whether the last command finished. Sending a request again may incur another charge.

## Try it from source

You’ll need Git and [Bun 1.4.4](package.json). The first install needs a connection to download dependencies.

> [!IMPORTANT]
> Use a separate test account on your machine with no existing OpenCode data. This build may still share configuration and storage paths with OpenCode.

From the root of your checkout, run these commands to open NautaCode on its own repository.

```sh
bun install --frozen-lockfile
bun run dev "$PWD"
```

Choose a compatible remote provider you have access to. Start with a read-only task like this one.

> Find the development command and explain how it launches the terminal interface. Leave all files unchanged.

## Privacy and costs

Your provider may receive code snippets and command output. Keep credentials and sensitive information out of the context you share. Check your provider’s rates and access terms before sending a request.

NautaCode requires no subscription. The planned **NautaCloud AI** integration will be optional and included in NautaCloud’s Plus and Pro plans. Other compatible providers will remain supported.

## Planned work

These features are planned and unavailable today. Track individual issues in the [roadmap](ROADMAP.md).

- **Unstable connections** — queue instructions offline and control when to retry requests.
- **Power outages** — verify which operations finished before resuming a session.
- **Data and spending** — reduce the context sent to the model and set per-task spending limits.

## Get involved

We welcome contributions in English and Spanish. See the [contributing guide](CONTRIBUTING.md) for package-level tests. When reporting an interruption, describe what you were doing, what finished and what you found when you returned. For security concerns, follow the [security policy](SECURITY.md).

NautaCode is an independent fork of [OpenCode](https://github.com/anomalyco/opencode). It retains the original copyright notices and [MIT license](LICENSE).
