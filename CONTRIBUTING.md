# Contributing to NautaCode

NautaCode is in initial development, with a focus on developers facing unreliable or expensive connectivity in Cuba and elsewhere. English and Spanish contributions are welcome. The resilience roadmap is planned work; please check the current code before describing a feature as available.

The changes most likely to be accepted are:

- Bug fixes
- Additional LSPs and formatters
- LLM performance improvements
- Environment-specific fixes
- Missing standard behavior
- Documentation improvements

UI and core product features require design review before implementation. If you are unsure whether a change fits, ask a maintainer or check the [NautaCode issues](https://github.com/NautaCloud/nautacode/issues). The proposed backlog is recorded in [docs/maintainer/bootstrap.md](docs/maintainer/bootstrap.md) and the published issues are linked in [ROADMAP.md](ROADMAP.md).

Want to take on an issue? Leave a comment and a maintainer may assign it unless it is already being worked on.

> [!NOTE]
> PRs that ignore these guardrails will likely be closed.

## Adding Providers

Discuss provider integration in a NautaCode issue before implementation. Preserve compatibility with existing providers and verify access restrictions before making availability claims.

## Development

Use the Bun version in the `packageManager` field of [`package.json`](./package.json), currently `1.4.4`. From the repository root:

```bash
bun install --frozen-lockfile
bun run dev [directory]
```

`bun run dev` runs the current CLI and TUI. Pass a directory to open another project, or `.` to open this repository. The independent NautaCode command and local profile are not implemented yet; use an isolated test home to protect existing profiles.

### Setup on a slow or metered connection

Measured on 2026-12-19 on macOS arm64 with Bun 1.4.4; other platforms download different native packages, so treat the numbers as a guide.

| Step | Download / disk |
|---|---|
| `git clone https://github.com/NautaCloud/nautacode` | about 14 MB of history (`dev` has 11 commits), about 60 MB of files, 2.5 s on a fast link |
| `bun install --frozen-lockfile` | about 1.1 GB in `node_modules`, plus about 1.1 GB in Bun's cache the first time |

The install is the heavy part, not the repository. Things that save time and disk:

- **Install once, then reuse Bun's cache.** A second install, or a re-install after `rm -rf node_modules packages/*/node_modules`, takes about a second and downloads nothing.
- **Delete a stale `node_modules`.** A checkout that has lived through many dependency changes can reach several GB with packages the lockfile no longer lists. Reinstalling from the lockfile gets back to about 1.1 GB.
- **`bun install --filter <package>` does not help much.** `@opencode/cli` depends on almost the whole workspace (1.0 GB instead of 1.1 GB). It only helps for small packages such as `@opencode/script`.
- **You can carry the dependencies on a USB drive.** On a machine with internet run `BUN_INSTALL_CACHE_DIR=/path/to/cache bun install --frozen-lockfile`, copy that folder (about 1.1 GB; Bun's default cache, `bun pm cache`, can be much larger because it keeps every version it ever downloaded), and on the other machine set the same `BUN_INSTALL_CACHE_DIR` before `bun install --frozen-lockfile`. Verified: installing from a copied cache downloaded nothing.
- Core tests that search files need `ripgrep` (`rg`) on your `PATH`; otherwise they try to download it from GitHub.
- If `bun run typecheck` reports errors in files you did not touch, look for a stray `node_modules` in a parent directory of the repository (for example `~/node_modules`); its `@types/node` can shadow the repository's.

### Configuracion con conexion lenta o limitada

Medido el 2026-12-19 en macOS arm64 con Bun 1.4.4; en otras plataformas se descargan otros paquetes nativos, asi que son valores de referencia.

- `git clone`: unos 14 MB de historial y unos 60 MB de archivos. `bun install --frozen-lockfile`: unos 1.1 GB en `node_modules` mas otros 1.1 GB en la cache de Bun la primera vez. **Lo pesado es la instalacion, no el repositorio.**
- Una segunda instalacion, o reinstalar tras borrar `node_modules`, tarda alrededor de un segundo y no descarga nada porque usa la cache de Bun.
- Si tu `node_modules` creció mucho con el tiempo, borralo y reinstala desde el lockfile.
- `bun install --filter` casi no ahorra, porque `@opencode/cli` depende de casi todo el workspace.
- Puedes llevar las dependencias en una memoria USB: en una maquina con internet ejecuta `BUN_INSTALL_CACHE_DIR=/ruta/cache bun install --frozen-lockfile`, copia esa carpeta (unos 1.1 GB; la cache por defecto de Bun puede ser mucho mayor porque guarda todas las versiones que descargo) y en la otra maquina define la misma variable antes de `bun install --frozen-lockfile`. Verificado: instalar desde una cache copiada no descargo nada.
- Los tests de `core` que buscan archivos necesitan `ripgrep` (`rg`) en el `PATH`; si no, intentan descargarlo de GitHub.

### Packages

- `packages/schema`: shared wire and storage contracts
- `packages/core`: domain behavior and persistence
- `packages/protocol`: public API definitions
- `packages/server`: HTTP server and runtime composition
- `packages/client`: generated TypeScript clients
- `packages/cli`: command-line entrypoint and service lifecycle
- `packages/tui`: terminal interface
- `packages/plugin`: plugin API

### Verification

Run typechecks, and tests where defined, from the affected package rather than the repository root:

```bash
cd packages/core
bun run test
bun typecheck
```

After changing the public Protocol or Server `HttpApi`, run `bun run generate` from `packages/client`; never edit generated client files directly.

Follow the repository [style guide](CLAUDE.md).

## Large files

Git history is downloaded by every contributor, so large and binary files are blocked in pull requests (NC-041). A CI check fails when a PR adds a file over 1 MB or with a binary or media extension (`.exe`, `.mp4`, `.zip`, `.wasm`, fonts, and similar). To check your branch locally:

```bash
bun run script/check-large-files.ts origin/dev --include-untracked
```

If a file is intentional, add its path or glob to `.github/large-files-allowlist.txt` and explain why in the PR.

## Archivos grandes

Todos los contribuidores descargan el historial de Git, por eso los PR no pueden agregar archivos grandes o binarios (NC-041). Una verificacion de CI falla si un PR agrega un archivo de mas de 1 MB o con extension binaria o multimedia. Para revisar tu rama localmente usa el comando de arriba. Si el archivo es intencional, agrega su ruta a `.github/large-files-allowlist.txt` y explica por que en el PR.

## Pull Requests

### Link Issues When Required

Bug fixes, chores, and tests must reference an existing issue. Documentation, refactor, and feature PRs are exempt from the automated linked-issue check. When required, use `Fixes #123` or `Closes #123` in the PR description.

Before implementing new functionality, open a feature request describing the problem, why it belongs in NautaCode, and your proposed approach if you have one. Wait for design approval before opening the implementation PR.

Base branches on `dev` and complete the provided pull request template.

### Branches

`dev` is the only long-lived branch. It should always build and pass the checks for the packages it touches.

- Create one short-lived branch from `dev` per issue and open one PR per issue. Name it `type/nc-XXX-short-slug`, for example `feat/nc-005-connection-state` or `docs/nc-018-low-connectivity`. Use the same types as PR titles.
- Keep branches short-lived and rebase or merge `dev` into them regularly to avoid large conflicts.
- Maintainers prefer squash merges so each issue lands as one conventional commit. Delete the branch after merging.
- Never force-push shared branches and never push to `upstream`.
- Releases are tags on `dev`. A `release/<version>` branch is created only when a patch to an already published version is needed.

#### Syncing with OpenCode

Upstream syncs follow [docs/UPSTREAM.md](docs/UPSTREAM.md). Sync from an exact upstream tag or commit, not from the tip of its default branch. Use a `sync/opencode-<version>` branch, preserve upstream attribution and open the PR against `dev`. Keep fork-specific changes modular so syncs stay small.

### Keep It Focused

- Keep PRs small and focused.
- Explain the problem and why the change fixes it.
- Check whether the functionality already exists.
- For UI changes, include before-and-after screenshots or video.
- For logic changes, explain what you tested and how a reviewer can verify it.

### Keep It Brief

Long, AI-generated PR descriptions and issues may be ignored. Write a short explanation in your own words. If the change cannot be explained briefly, the PR may be too large.

### Use Conventional Titles

Use `type(scope): summary`. Supported types are `feat`, `fix`, `docs`, `chore`, `refactor`, and `test`. The scope is optional.

Examples:

- `docs: update contributing guide`
- `fix(tui): restore scroll position`
- `feat(app): add workspace search`

## Issues

Bug reports and feature requests should use the NautaCode issue templates. Do not post credentials, private code, sensitive prompts, or personal information in public issues.

Automated checks flag missing templates, placeholder text, AI-generated walls of text, and missing meaningful content. You have two hours to correct a flagged issue before it closes automatically. Ask a maintainer if an issue was flagged incorrectly.
