# Sizes / Tamanos

What NautaCode weighs, measured on 2026-12-21 on macOS arm64 with Bun 1.4.4 and npm 11.20. Numbers are **measured, not promised**; they change with every release. Reproduce them with the commands at the end.

Cuanto pesa NautaCode: cifras medidas, no prometidas.

## What a user downloads (macOS arm64, version 0.1.0 build)

| | Size |
|---|---:|
| Compiled binary (uncompressed) | 138.8 MB |
| Binary gzipped (level 9) | 57.6 MB |
| npm package `@nautacode/cli-darwin-arm64` (what `npm install` downloads for the binary) | **57.4 MB** |
| npm package `nautacode` (the launcher) | 4 KB |
| `.tar.gz` archive (for offline use, `docs/install-offline.md`) | 57.6 MB |
| Installed on disk after `npm install` | **132.4 MB** |

Not measured here: the other targets. The CI dry run (`0.1.0-rc.0`, run 50450656326) built all 12 targets and uploaded one artifact of about 1.6 GB holding all 25 packages and archives; per-platform figures need the individual files. The Windows and Linux binaries are expected to be of the same order, which is a guess until measured.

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

What was **not** checked, so slimming is not ruled out: which bundled dependencies make up the 49.6 MB (a bundle analysis was not done), and whether provider SDKs or the tool set could be loaded on demand. Those would be the next places to look.

## What a contributor downloads

| | Size |
|---|---:|
| Tracked files at `dev` (4,141 files) | 51.8 MB |
| Largest: `models-dev/snapshot.txt` | 10.5 MB (costs about 0.2 MB per update in history, `docs/models-snapshot.md`) |
| `node_modules` after a clean `bun install --frozen-lockfile` | about 1.1 GB (measured on 2026-12-18, see the NC-033 issue) |
| `.git` of a full local clone of the old history | about 1.1 GB; a fresh clone from GitHub is much smaller (stale branches were deleted), not re-measured here |

## Keeping it from growing

CI runs two jobs on every PR: `large-files` fails if you add a file above the limit that is not on `.github/large-files-allowlist.txt`, and `size-report` writes the table above to the job summary with the delta against the base branch. The report is **informational and never fails a build**. Separately, the **Release workflow** (manual, it builds every target) now runs `script/size-budget.ts` after packing: it fails when a package is over its limit in `docs/maintainer/size-budget.json` or a budgeted package was not produced, and prints every package's size in the job summary. Only `nautacode` and `nautacode-cli-darwin-arm64` have a limit so far (10% above the measured size); the other targets are listed as "none yet" until a Release run measures them. It does not run on every pull request, because building every target is slow.

## If installation scripts are disabled

`npm install --ignore-scripts` (common in locked-down environments) leaves a placeholder instead of the binary. Running it now prints, in English and Spanish, `Fix: run 'npm rebuild nautacode'`. That command was tested: it installs the binary. Installing with scripts enabled has the same effect. Newer npm versions also print a warning about install scripts (`npm install-scripts ls`); the install still worked on npm 11.20.

## Reproduce

```bash
bun run script/size-report.ts --base=origin/dev
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run --cwd packages/cli build --single --skip-install
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run script/pack.ts
ls -l dist/npm dist/archives
```
