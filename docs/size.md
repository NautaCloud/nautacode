# Sizes / Tamanos

What NautaCode weighs, measured on 2026-12-21 on macOS arm64 with Bun 1.4.4 and npm 11.20. Numbers are **measured, not promised**; they change with every release. Reproduce them with the commands at the end.

Cuanto pesa NautaCode: cifras medidas, no prometidas.

## What a user downloads (macOS arm64, version 0.1.0 build)

| | Size |
|---|---:|
| Compiled binary (uncompressed) | 138.8 MB |
| Binary gzipped (level 9) | 57.6 MB |
| npm package `@nautacloud/nautacode-cli-darwin-arm64` (what `npm install` downloads for the binary) | **57.4 MB** |
| npm package `@nautacloud/nautacode` (the launcher) | 4 KB |
| `.tar.gz` archive (for offline use, `docs/install-offline.md`) | 57.6 MB |
| Installed on disk after `npm install` | **132.4 MB** |

Packed npm packages of every target, measured in the CI dry run `0.1.0-rc.3` (run 51126246191, built on Linux; 1 MB = 1,000,000 bytes):

| Package | Size |
|---|---:|
| `cli-darwin-arm64` | 57.36 MB |
| `cli-darwin-x64` | 61.12 MB |
| `cli-linux-x64` (glibc) / `-musl` | 70.70 / 70.69 MB |
| `cli-linux-arm64` / `-musl` | 68.79 / 68.41 MB |
| `cli-windows-x64` | 73.35 MB |
| `cli-windows-arm64` | 66.48 MB |
| `-baseline` variants (x64) | identical to the normal ones, see #70 |

A person downloads one of these plus the 4 KB launcher. The macOS arm64 package built on Linux (57.36 MB) matches the one built on macOS (57.35 MB).

The binary has no bytecode, to keep the download small (decision for v1). It does not need Node or Bun on the machine.

## What is inside the binary (NC-032 audit)

Compared with a compiled Bun program that only prints "hi", measured the same day:

| | Uncompressed | Gzipped (what travels) |
|---|---:|---:|
| Bun runtime alone (empty program) | 89.2 MB | 40.8 MB |
| NautaCode binary | 138.8 MB | 57.6 MB |
| **NautaCode's own share** (code, assets, native libraries) | **49.6 MB** | **16.8 MB** |

So about **71% of the download is the Bun runtime**, which cannot be removed without changing how the program is built. Everything NautaCode can still slim is at most about 17 MB of the 57 MB download.

What was checked and found already lean:

- The release build is minified, has no source maps and no bytecode (bytecode would add tens of MB).
- **No web UI is embedded.** Building with and without `--skip-web-ui` gives the same binary (the app archive is empty), so there is nothing to remove there.
- Sizes here use 1 MB = 1,000,000 bytes. `script/size-report.ts` prints binary megabytes (1,048,576 bytes) under the same label, so its figures look about 5% smaller.

**Bundle analysis (measured 2026-12-22).** `NAUTACODE_BUNDLE_REPORT=1 bun run script/build.ts --single --skip-install --skip-web-ui` (in `packages/cli`) prints which packages contribute to the bundle, from Bun's metafile. The bundled **JavaScript is 17.4 MB minified, in 299 packages**; the other ~32 MB of NautaCode's 49.6 MB share are native libraries and embedded assets, not JavaScript. The biggest contributors:

| Package | MB | Share of the JavaScript |
|---|---:|---:|
| NautaCode `core` | 2.63 | 15.1% |
| `effect` | 2.20 | 12.6% |
| NautaCode `tui` | 1.31 | 7.5% |
| `@anthropic-ai/claude-agent-sdk` | 1.27 | 7.3% |
| `@opentui/core` | 1.23 | 7.1% |
| `ai` (provider layer) | 0.56 | 3.2% |
| `psychoscript` | 0.52 | 3.0% |
| `iconv-lite` | 0.50 | 2.9% |
| `@modelcontextprotocol/client` + `server` | 0.62 | 3.6% |
| `@babel/*` (parser, types, core, helpers, traverse, generator) | about 1.1 | about 6% |

No dependency outside the program's own code and `effect` is above 8%, and the compressed share of all JavaScript is a small part of the 57 MB download. Loading provider SDKs or `@babel` only on demand would save at most one or two megabytes of the download and would change how upstream code is loaded, so it was **not done** (decision for v1: not worth the risk to upstream compatibility). The next place to look, if the download must shrink, is the ~32 MB of native libraries and assets, which this report does not break down.

## What a contributor downloads

| | Size |
|---|---:|
| Tracked files at `dev` (4,141 files) | 51.8 MB |
| Largest: `models-dev/snapshot.txt` | 10.5 MB (costs about 0.2 MB per update in history, `docs/models-snapshot.md`) |
| `node_modules` after a clean `bun install --frozen-lockfile` | about 1.1 GB (measured on 2026-12-18, see the NC-033 issue) |
| `.git` of a full local clone of the old history | about 1.1 GB; a fresh clone from GitHub is much smaller (stale branches were deleted), not re-measured here |

## Keeping it from growing

CI runs two jobs on every PR: `large-files` fails if you add a file above the limit that is not on `.github/large-files-allowlist.txt`, and `size-report` writes the table above to the job summary with the delta against the base branch. The report is **informational and never fails a build**. Separately, the **Release workflow** (manual, it builds every target) now runs `script/size-budget.ts` after packing: it fails when a package is over its limit in `docs/maintainer/size-budget.json` or a budgeted package was not produced, and prints every package's size in the job summary. Every package has a limit 10% above the size measured in the `0.1.0-rc.3` dry run. It does not run on every pull request, because building every target is slow.

## If installation scripts are disabled

`npm install --ignore-scripts` (common in locked-down environments) leaves a placeholder instead of the binary. Running it now prints, in English and Spanish, `Fix: run 'npm rebuild @nautacloud/nautacode'`. That command was tested: it installs the binary. Installing with scripts enabled has the same effect. Newer npm versions also print a warning about install scripts (`npm install-scripts ls`); the install still worked on npm 11.20.

## Reproduce

```bash
bun run script/size-report.ts --base=origin/dev
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run --cwd packages/cli build --single --skip-install
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run script/pack.ts
ls -l dist/npm dist/archives
```

## Test fixtures / Fixtures de prueba

The recorded provider responses under `packages/ai/test/fixtures` were 8.9 MB (2.9 MB compressed in git), of which about 3.2 MB were base64 images, audio and video returned by the media examples. In `recordings/examples/media/` every base64 payload over 3,000 characters was replaced by a 1x1 PNG (NC-035). The recording format is unchanged and the 2,695 tests of `packages/ai` still pass offline. If you re-record these examples, the new payloads will be large again: trim them the same way before committing.
