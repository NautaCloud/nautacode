# NautaCode — Agent Instructions

## Project

NautaCode is a free MIT-licensed AI coding agent forked from [OpenCode](https://github.com/anomalyco/opencode), designed for developers in Cuba and other environments with unreliable internet, expensive bandwidth and power interruptions.

- Product name: **NautaCode**; CLI: `nautacode`; wordmark: `nautacode_`.
- Tagline: **Built to keep going.**
- NautaCode has its own identity and release lifecycle, while retaining upstream attribution and license notices.
- NautaCloud AI is an optional remote inference provider integrated into NautaCloud's Plus and Pro subscriptions. Other compatible remote providers remain supported. NautaCode itself is free and does not require a subscription.

## Maintainer references

The setup brief is archived at `docs/maintainer/bootstrap.md`; issue seeds are in `docs/maintainer/backlog.md` and current planning in `ROADMAP.md`.

## Product constraints

- Local execution of the agent and tools; local repositories, checkpoints and session state. Remote model inference only.
- No local LLMs, remote workspaces, remote agents or additional cloud infrastructure dedicated to NautaCode resilience. Do not unnecessarily remove inherited internals or break upstream compatibility.
- The agent cannot generate new model decisions without connectivity. Already received, complete and authorized local tool actions may continue safely; pause when further inference or network access is required.
- Recover locally from interruptions using persistent state and verified checkpoints. Do not promise exact recovery of interrupted remote responses unless a provider explicitly supports it; retries can cost additional money.
- Spanish and English accessibility; efficient bandwidth, context and budget management. Do not claim unimplemented features as available.
- Never bypass provider restrictions or imply verified commercial availability in Cuba without evidence.

## Development rules

Read the checked-out upstream instructions, package manifests, lockfiles and test guides. Use the actual pinned Bun requirement and actual package-level test commands. Avoid blanket renaming, unnecessary dependencies and major changes to upstream internals. Keep fork-specific changes modular and record deliberate divergence.

Preserve upstream copyright and MIT notices. Do not overwrite or migrate existing OpenCode user data automatically. NautaCode's binary, config, cache, storage, identifiers and update targets must coexist safely with OpenCode.

For every new feature, consider disconnected operation, cancellation, retry costs, crash recovery, user permissions, privacy and testability. Never execute partial tool calls or repeat operations with unknown external effects without verification or approval. Preserve existing user changes. Never store credentials in source, fixtures, logs or public issues. Use local fake inference services for tests instead of paid production calls.

## Git and collaboration

`origin` must be the verified existing NautaCode fork; `upstream` must point to `https://github.com/anomalyco/opencode.git`. Never push upstream. Preserve the existing default branch unless approved otherwise. Use scoped branches and conventional commits; do not force-push, merge PRs automatically or alter branch protections without approval. Audit inherited workflows before enabling CI or releases. Work on one scoped issue per PR and link the issue, tests and actual verification.

Create public issues only in the verified NautaCode repository; avoid duplicates using stable issue identifiers and existing titles. Leave future issues unassigned. If GitHub permissions are missing, draft the backlog locally and report it as unpublished. Never claim successful changes without verification.

## Branding direction

Use approved assets if present. Otherwise start with original flat geometric N/cursor artwork, `nautacode_`, deep black `#101418`, signal mint `#5EEAD4`, soft white `#F4F7F7` and recovery amber `#FBBF24` for warnings only. Use the existing terminal monospace stack and theme system. Preserve keyboard interactions and accessible contrast. No OpenCode logo reuse, flags or implied AWS endorsement.

## Verification

Before finishing, report actual branch and upstream SHA/tag, changed files, checks performed and outcomes, real TUI evidence if feasible, issue/PR links if created, unresolved blockers and untested platforms. Distinguish completed work from planned work. Do not make up installation URLs or published artifacts.

## Upstream engineering rules

Preserve nested instructions. Generate clients from `packages/client` after Protocol or Server API changes. maintain Schema → Core and Protocol → Server dependency direction. Do not add Changesets. Run tests and typechecks from affected packages. Preserve asynchronous plugin loading and session durability semantics.
