# Releasing NautaCode to npm / Publicar NautaCode en npm

Status (2026-12-23): **`0.1.0-rc.1` is published** on npm (CI run [51213126320](https://github.com/NautaCloud/nautacode/actions/runs/51213126320), from `dev` at `0de3d70b1a`), all 13 packages with provenance, under the tags `next` and `latest`. After publishing, `npm install -g @nautacloud/nautacode@next` was run on macOS arm64 and `nautacode --version`, `doctor` and the Spanish `--help` worked. Earlier, the dry run `0.1.0-rc.0` ([run 50450656326](https://github.com/NautaCloud/nautacode/actions/runs/50450656326)) cross-compiled all 12 targets and verified the install on Linux, macOS and Windows runners.

Estado (2026-12-23): **`0.1.0-rc.1` esta publicada** en npm (los 13 paquetes, con procedencia), con las etiquetas `next` y `latest`. Despues de publicar se instalo en macOS arm64 con `npm install -g @nautacloud/nautacode@next` y funcionaron `nautacode --version`, `doctor` y `--help` en espanol.

Right after the first publish npm answered 404 for a few minutes, although the job had finished: wait before concluding that it failed. The registry also shows a `0.0.0-stage` version next to `0.1.0-rc.1`; it was not created by this repository's workflow.

Un 404 durante los primeros minutos despues de publicar es normal: espera antes de concluir que fallo.

## What is published

- `@nautacloud/nautacode`: the main package. It contains only `package.json`, `postinstall.mjs`, `LICENSE` and a placeholder `bin/nautacode.exe`; `postinstall` replaces the placeholder with a link to the right binary at install time. Its `bin` is `nautacode`.
- `@nautacloud/nautacode-cli-<os>-<arch>[-baseline][-musl]`: one package per target with the compiled binary (macOS, Linux glibc and musl, Windows; arm64 and x64; x64 `baseline` variants for CPUs without AVX2).

Workspace packages (`@opencode/*`) are compiled into the binary and are **not** published. The scope is `@nautacloud`, the npm account that publishes (`nautacloud`; no organization is needed for public packages under a user scope). The command a person types is still `nautacode`. 

## Before the first publish (needs a maintainer)

1. **npm account and names.** Log in as the npm user `nautacloud` (`npm whoami`), which owns the scope `@nautacloud`. Do not publish under a name you do not control.
2. **Token.** Create an automation token for that account and store it as the repository secret `NPM_TOKEN`. Never commit it, paste it in an issue or print it in logs.
3. **Approval gate.** In GitHub, create the environment `npm`, add yourself as a required reviewer, and restrict its deployment branches to `dev`. The `publish` job also checks in the workflow that it runs from `dev`, so a dispatch from another branch can build and test but never publish.
4. **Provenance.** `--provenance` needs the job's `id-token: write` permission (already set) and a public repository.
5. **Prefer trusted publishing later.** Once the packages exist on npm, configure npm trusted publishing (OIDC) for this repository and workflow, then remove `NPM_TOKEN`. A long-lived token is the weaker option and is used here only because trusted publishing needs the package to exist first.

## Dry run (safe, publishes nothing)

Actions, "Release", run workflow with `version` (for example `0.1.0-rc.1`) and `publish` **off**. It builds every target, packs, writes `SHA256SUMS`, then installs the packages from the tarballs on Ubuntu, macOS and Windows runners and runs `nautacode --version`, `--help` and `doctor`.

Locally, for your own platform:

```bash
bun install --frozen-lockfile
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run --cwd packages/cli build --single --skip-install
OPENCODE_CHANNEL=latest OPENCODE_VERSION=0.1.0 bun run script/pack.ts
bun run script/verify-package.ts
```

(`OPENCODE_VERSION` and `OPENCODE_CHANNEL` keep their upstream names because the build scripts still read them.)

## If the macOS job is cancelled

In four of the last six dry runs `smoke (macos-latest)` ended `cancelled` with no step run. The job annotation says `The job was not acquired by Runner of type hosted even after multiple attempts` (GitHub's macOS arm64 capacity), not a failure of the code. Because `publish` waits for every smoke job, a cancelled one blocks publishing. Rerun only the failed job: `gh run rerun <run-id> --failed`. It passed on the first rerun (run 51138041294). Do not publish while any smoke job is cancelled.

## Size budgets

The workflow checks the packed packages against `docs/maintainer/size-budget.json` before uploading them and fails if one is over its limit. After a dry run, copy the sizes from the job summary into that file (with some margin) for the targets that still say "none yet". Raise a limit only on purpose, in a pull request, with the reason.

## Publish

Run the same workflow with `publish` on and approve the `npm` environment. Platform packages are published first and `@nautacloud/nautacode` last, so an install never sees a main package whose binary package is missing. A version with a `-` (for example `0.1.0-rc.1`) is published under the `next` tag; a plain version under `latest`.

## After publishing: update the README

`docs/maintainer/README.release-draft.md` (and the Spanish draft) holds `<<PLACEHOLDERS>>`. Replace each only with a value you have just checked; never copy the draft over `README.md` with placeholders left. What is already verified, and what to fill in:

| Placeholder | Fill with | Already verified? |
|---|---|---|
| `<<VERSION>>`, `<<RELEASE_DATE>>`, `<<RELEASE_NOTES_URL>>` | The published version, its date, and the GitHub release page you created | At publish time |
| Supported platforms | Only the targets whose install-and-run check passed in the `smoke` job (today: Linux x64, macOS arm64 and Windows x64 runners) | Per run |
| `<<VERIFIED_INSTALL_COMMAND>>` | `npm install -g @nautacloud/nautacode`, after running it yourself on a clean machine | The tarball install is verified; the registry install is not until published |
| Offline install | `npm install -g ./nautacloud-nautacode-<version>.tgz ./nautacloud-nautacode-cli-<os>-<arch>-<version>.tgz` from the files in the release, plus the `shasum -a 256` check against `SHA256SUMS` | The tarball install path is verified by `script/verify-package.ts` |
| `<<VERIFIED_UNINSTALL_COMMAND>>` | `npm uninstall -g nautacode`, after running it yourself | No |
| Updates | "NautaCode does not check for updates. Install the new version with npm when you choose to." | Yes: the updater is inert, see `docs/outbound-traffic.md` |
| NautaCloud AI paragraph | Leave out until NC-001 and NC-002 ship and availability is verified | No |

Do not list features marked `[PLANNED]` in the draft.

## What is not covered

- **Code signing.** macOS Gatekeeper and Windows SmartScreen may warn on first run. Only SHA-256 checksums are provided (`dist/SHA256SUMS`, and the archives); document the warning in the release notes.
- **Linux arm64, Windows arm64, macOS Intel, musl and baseline targets** are built (and listed in `SHA256SUMS`) but not installed and run in CI (no runner configured). Treat them as untested. The dry-run artifact was about 1.5 GB for all targets.
- **Updates.** The updater is inert until there is a verified channel (see `docs/outbound-traffic.md`). Users update by installing the new version from npm.
- The first real `npm publish` is irreversible for that version number: npm does not allow reusing a version.
