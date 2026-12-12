# Upstream relationship

NautaCode is an independent MIT-licensed fork of [OpenCode](https://github.com/anomalyco/opencode). The last integrated upstream commit in this checkout is `7a5e6ab1ac1a3465e77ffca05d25bc5725ff2a48` on upstream `dev`. No tag points exactly to this commit; do not treat the package version `2.5.1` as an exact source tag. Preserve the original license and copyright notices.

`origin` is `https://github.com/NautaCloud/nautacode`; `upstream` is `https://github.com/anomalyco/opencode.git`. The fork's default branch is `dev`. Never push to `upstream`.

## Deliberate divergence

- NautaCode uses its own CLI name, development version, visual identity, and local data roots.
- NautaCode configuration and server discovery are being separated from OpenCode. Internal `@opencode/*` workspace package names remain for compatibility with the upstream monorepo; they are not NautaCode distribution names.
- Inherited release, deployment, and triage workflows are disabled pending a fork-specific review.
- The initial public documentation covers English and Spanish only. Removed inherited translations remain in Git history.

## Sync procedure

1. Fetch `upstream` and its tags without pushing or resetting local branches.
2. Select and review an exact upstream tag or commit. Record the prior and selected SHAs here.
3. Create `sync/opencode-<version>` from the NautaCode integration branch.
4. Merge the selected upstream ref, resolve conflicts in the fork-specific seams, and preserve upstream attribution.
5. Run the relevant package tests and inspect profile isolation, CLI naming, assets, and automation.
6. Open a PR against `dev`. Do not merge automatically or publish from the sync branch.
