# nautacode_

![NautaCode mark](assets/branding/mark-dark.svg)

**Built to keep going.**

NautaCode is a free AI coding agent for developers in Cuba and anywhere internet access is unreliable or expensive. It is in early development and has no published release yet.

[Español](README.es.md) · [Contribute](CONTRIBUTING.md) · [License](LICENSE)

## Development checkout

The current code is an [OpenCode](https://github.com/anomalyco/opencode) fork. It still uses upstream command names, data paths, and update settings. Use an isolated test home so this build does not access an existing profile. A separate `nautacode` executable and profile are being prepared.

The agent and tools run locally. Model inference needs a compatible remote provider and a connection. Connection recovery, an offline prompt queue, budget controls, and NautaCloud AI integration are planned; they are not available today. Desktop and web builds are not validated for NautaCode.

## Run from source

Use Bun `1.4.4`, as specified in [package.json](package.json). From the repository root:

```sh
bun install --frozen-lockfile
bun run dev
```

These source commands use the inherited development entry point. See [CONTRIBUTING.md](CONTRIBUTING.md) for package-level checks. The proposed work is recorded in the [bootstrap brief](docs/maintainer/bootstrap.md); its issue backlog is published in [the roadmap](ROADMAP.md).

## Attribution

NautaCode is an independent fork of OpenCode. Original copyright notices and the [MIT license](LICENSE) remain in place. The upstream maintainers do not endorse this project.
