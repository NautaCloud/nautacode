# Upstream relationship

NautaCode is an independent MIT-licensed fork of [OpenCode](https://github.com/anomalyco/opencode). The last integrated upstream commit in this checkout is `7a5e6ab1ac1a3465e77ffca05d25bc5725ff2a48` on upstream `dev`. No tag points exactly to this commit; do not treat the package version `2.5.1` as an exact source tag. Preserve the original license and copyright notices.

`origin` is `https://github.com/NautaCloud/nautacode`; `upstream` is `https://github.com/anomalyco/opencode.git`. The fork's default branch is `dev`. Never push to `upstream`.

## Deliberate divergence

- NautaCode uses its own CLI name, development version, visual identity, and local data roots.
- NautaCode configuration and server discovery are being separated from OpenCode. Internal `@opencode/*` workspace package names remain for compatibility with the upstream monorepo; they are not NautaCode distribution names.
- Inherited release, deployment, and triage workflows are disabled pending a fork-specific review.
- The initial public documentation covers English and Spanish only. Removed inherited translations remain in Git history.
- The shipped updater is inert until NautaCode has its own verified distribution channel (see `docs/outbound-traffic.md`); the inherited updater would have contacted OpenCode's update service.

## Repository history

`dev` starts at the commit `chore: initial NautaCode release baseline`, which carries the upstream tree at the integrated commit above. The upstream commit history before that point is **not** part of this repository: it lives in [anomalyco/opencode](https://github.com/anomalyco/opencode), which remains the source for attribution and for `git blame` of inherited code.

On 2026-12-19 the stale branch `chore/nautacode-bootstrap` (24,748 upstream commits, about 670 MB) and nine other branches of already merged pull requests were deleted from `origin`. A plain `git clone` went from about 1 GB to about 14 MB, with no history rewrite, no force-push and no change to any `dev` commit hash. A full backup of every ref before the deletion exists outside the repository (a mirror clone and a verified `git bundle`), and GitHub keeps pull request head refs such as `refs/pull/20/head`.

Because the sync procedure below merges an upstream ref, the first sync will fetch upstream history through the `upstream` remote. That is expected and only affects the machine doing the sync.

## Sync procedure

1. Fetch `upstream` and its tags without pushing or resetting local branches.
2. Select and review an exact upstream tag or commit. Record the prior and selected SHAs here.
3. Create `sync/opencode-<version>` from the NautaCode integration branch.
4. Merge the selected upstream ref, resolve conflicts in the fork-specific seams, and preserve upstream attribution.
5. Run the relevant package tests and inspect profile isolation, CLI naming, assets, and automation.
6. Open a PR against `dev`. Do not merge automatically or publish from the sync branch.
