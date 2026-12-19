# M5 backlog — Cuba developer experience and size

Published on 2026-12-18 as issues #23–#43 in the verified NautaCode repository. The issues remain the source of truth for status. NC-040 was dropped and not published.

Same conventions as `backlog.md`: community-facing English, `enhancement` and `help wanted` unless another type fits. Nothing here claims verified commercial availability in Cuba; assumptions about users' networks, hardware and payment methods must be validated with real developers first (see NC-040).

Size figures below were measured on a local checkout on 2026-12-18 and must be re-measured before work starts.

### M5a — Connectivity and installation

#### [NC-020](https://github.com/NautaCloud/nautacode/issues/23) — Add a `nautacode doctor` diagnostic command
- Labels: `area:network`, `area:ux`, `priority:P1`; dependency: none.
- Goal: let a user find out why NautaCode cannot reach a provider, with actionable messages in English and Spanish.
- Acceptance: checks DNS, TCP/TLS reachability of the configured provider base URL, proxy settings, system clock skew, credential presence (never values), free disk space, and write access to config/cache/storage paths. Output is copy-pasteable into an issue with secrets redacted. No requests to hosts the user did not configure. Exit codes distinguish failure classes.
- Tests: fake server for success, DNS failure, TLS failure, 401, clock skew; redaction test.

#### [NC-021](https://github.com/NautaCloud/nautacode/issues/24) — Support HTTP(S) proxies and restricted networks
- Labels: `area:network`, `priority:P1`; dependency: none.
- Goal: work behind authenticated proxies, custom CA certificates and filtered DNS.
- Acceptance: honor `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY` and a documented config equivalent; custom CA bundle option; proxy credentials never logged; clear errors for proxy auth failure. Verify what the pinned Bun runtime and existing provider SDKs already support before adding code. No bypassing of provider restrictions.
- Tests: local proxy fixture (plain, authenticated, CONNECT failure), custom CA fixture.

#### [NC-022](https://github.com/NautaCloud/nautacode/issues/25) — Provide an offline installation bundle
- Labels: `area:testing`, `priority:P1`, `needs-design`; depends on NC-019.
- Goal: let a developer install NautaCode from a single file received by USB, local network or another machine.
- Acceptance: one archive per platform with the binary, checksums and a verification script; documented checksum/signature verification; install and uninstall without network; coexists with OpenCode and migrates no OpenCode data. Do not publish URLs or artifacts that do not exist.
- Tests: install on a clean profile with network disabled; checksum mismatch rejected; uninstall leaves OpenCode intact.

#### [NC-023](https://github.com/NautaCloud/nautacode/issues/26) — Make updates small, resumable and opt-in
- Labels: `area:network`, `area:efficiency`, `priority:P1`, `needs-design`; depends on NC-019.
- Goal: avoid failed or wasteful large downloads.
- Acceptance: update check is cheap and never downloads automatically; downloads resume after interruption and verify checksums before replacing the binary; failed update leaves the working version in place; show download size before confirming; investigate delta updates and report feasibility before implementing.
- Tests: interrupted download, corrupted download, power loss during replace, rollback.

#### [NC-024](https://github.com/NautaCloud/nautacode/issues/27) — Add session data-usage meter and threshold alerts
- Labels: `area:efficiency`, `area:ux`, `priority:P1`; depends on NC-012.
- Goal: help users on metered or quota-limited connections see what NautaCode transfers.
- Acceptance: show bytes sent/received per session and per task as measured by the client; optional user-defined threshold with warning and pause; clearly labeled as the client's own measurement, not the carrier's billing. No telemetry.
- Tests: fake server with known payload sizes; threshold reached; restart persistence.

#### [NC-025](https://github.com/NautaCloud/nautacode/issues/28) — Show a cost and token estimate before long tasks
- Labels: `area:budget`, `area:ux`, `priority:P2`; depends on NC-004.
- Goal: let users confirm before expensive operations.
- Acceptance: estimates are labeled as estimates and use provider-supplied rates only; unknown rates show "unknown", never a guess; confirmation is optional and configurable.
- Tests: known rate, unknown rate, estimate vs actual divergence display.

### M5b — Hardware, privacy and language

#### [NC-026](https://github.com/NautaCloud/nautacode/issues/29) — Add a low-power / low-resource TUI mode
- Labels: `area:ux`, `area:efficiency`, `priority:P2`; dependency: none.
- Goal: reduce CPU, redraws and memory on old laptops and battery backup.
- Acceptance: configurable reduced animation and refresh rate; measured CPU/RAM before and after on a reference low-end profile, recorded in the issue; keyboard interactions and accessible contrast preserved.
- Tests: renderer output comparison; documented benchmark method.

#### [NC-027](https://github.com/NautaCloud/nautacode/issues/30) — Redact secrets before sending context to a provider
- Labels: `area:efficiency`, `priority:P1`, `needs-design`; dependency: none.
- Goal: reduce accidental leakage of keys and `.env` values and reduce wasted tokens.
- Acceptance: configurable detectors for common secret formats and ignored files; show what was redacted; never log the secret; no false sense of security documented (best-effort).
- Tests: fixtures with fake secrets only; false-positive handling; opt-out.

#### [NC-028](https://github.com/NautaCloud/nautacode/issues/31) — Document and test the no-telemetry default and outbound traffic
- Labels: `documentation`, `area:testing`, `priority:P1`; dependency: none.
- Goal: users can trust what leaves their machine.
- Acceptance: inventory every outbound request of a default session (inherited upstream features included: update checks, model catalog fetch, share links, analytics if any) and disable or make opt-in anything unrelated to configured inference; document the result in English and Spanish; add a test that fails on unexpected hosts.
- Tests: network-capture test against a local fake environment.

#### [NC-029](https://github.com/NautaCloud/nautacode/issues/32) — Complete Spanish localization of the TUI and CLI
- Labels: `area:ux`, `priority:P2`; add `good first issue` once scoped; coordinate with NC-017.
- Goal: Spanish for all user-visible strings, not only connectivity.
- Acceptance: use existing localization conventions; locale selection and English fallback; no truncation in narrow terminals; translations reviewed by a native speaker.
- Tests: locale selection, fallback, long strings, renderer output.

#### [NC-030](https://github.com/NautaCloud/nautacode/issues/33) — Add a guided first-run experience
- Labels: `area:ux`, `priority:P2`; depends on NC-020.
- Goal: explain provider setup, offline behavior and costs on first launch.
- Acceptance: skippable, bilingual, keyboard accessible; no network call required to show it; does not claim unavailable features.
- Tests: first-run vs repeat run, skip, locale.

### M5c — Package and repository size

#### [NC-031](https://github.com/NautaCloud/nautacode/issues/34) — Establish size budgets and a CI size report
- Labels: `area:efficiency`, `area:testing`, `priority:P1`; dependency: none.
- Goal: stop size from regressing silently.
- Acceptance: measure and record per-platform binary/archive size, install-from-scratch size and download size; publish the numbers in `docs/`; CI job reports deltas on PRs (non-blocking at first); audit workflows before enabling.
- Tests: script runs locally against a clean build and prints reproducible numbers.

#### [NC-032](https://github.com/NautaCloud/nautacode/issues/35) — Audit and slim the shipped binary
- Labels: `area:efficiency`, `priority:P1`; depends on NC-031.
- Goal: reduce what end users download.
- Acceptance: list what the compiled artifact bundles (providers, plugins, fonts, wasm, models snapshot); lazy-load or drop what is unused by default, without breaking upstream compatibility; check the 10 MB `packages/core/src/models-dev/snapshot.txt` for compression or on-demand fetch with an offline fallback; report before/after sizes and startup time.
- Tests: smoke test of the slimmed artifact; provider regression test.

#### [NC-033](https://github.com/NautaCloud/nautacode/issues/36) — Reduce contributor install size (platform-specific dependencies)
- Labels: `area:efficiency`, `priority:P1`; dependency: none.
- Goal: a contributor should only download binaries for their own platform.
- Acceptance: a clean `bun install --frozen-lockfile` produced about 1.1 GB of `node_modules` on macOS arm64 (a stale long-lived checkout had grown to about 7 GB with packages no longer in the lockfile). Largest items in the clean install: `@anthropic-ai/claude-agent-sdk` platform binary (about 240 MB), `@cloudflare/workerd` (about 110 MB) plus `miniflare` (about 20 MB), `drizzle-kit` (about 95 MB) and `effect` (about 60 MB). `miniflare`/`workerd` are used by `packages/core` tests and a `packages/server` script; remove or isolate them only if the code paths they test are no longer shipped. Do not modify the lockfile without verifying with the pinned Bun version.
- Tests: clean `bun install` before/after, sizes recorded, `bun typecheck` and package tests still pass.

#### [NC-034](https://github.com/NautaCloud/nautacode/issues/37) — Document a lightweight contributor setup
- Labels: `documentation`, `area:efficiency`, `priority:P1`; depends on NC-033 for final numbers.
- Goal: make it possible to contribute from a slow connection.
- Acceptance: the `.git` directory was about 1.1 GB. Measured from GitHub on 2026-12-18: `git clone --depth=1` downloaded about 13 MB of `.git` and `--filter=blob:none` about 68 MB, plus 61 MB of files; a cold `bun install --frozen-lockfile` produced 1.1 GB of `node_modules` plus 1.1 GB of Bun cache (macOS arm64). Document and verify partial/shallow clone options (`--filter=blob:none`, `--depth`), a minimal workspace install for only the packages needed, and how to run package-level tests. Provide the commands in English and Spanish, verified from a clean directory.
- Tests: follow the guide on a clean machine/profile and record download sizes.

#### [NC-035](https://github.com/NautaCloud/nautacode/issues/38) — Shrink and relocate large test fixtures
- Labels: `area:efficiency`, `area:testing`, `priority:P2`; dependency: none.
- Goal: smaller clones without losing test coverage.
- Acceptance: about 9 MB of recorded fixtures under `packages/ai/test/fixtures`, including a 2.2 MB media recording. Compress or trim, or fetch on demand with a documented fallback; tests remain deterministic and offline-capable; upstream recording format preserved.
- Tests: affected package tests pass offline.

#### [NC-036](https://github.com/NautaCloud/nautacode/issues/39) — Add contributor-friendly issue and PR templates in Spanish
- Labels: `documentation`, `good first issue`, `priority:P2`; dependency: none.
- Goal: lower the barrier for Spanish-speaking contributors.
- Acceptance: bilingual issue/PR templates and a Spanish `CONTRIBUTING` section; label guide for `good first issue`; no duplicated maintenance burden (single source where possible).
- Tests: review links and rendering.

#### [NC-037](https://github.com/NautaCloud/nautacode/issues/40) — Curate `good first issue` tickets with small, self-contained scope
- Labels: `documentation`, `priority:P2`; dependency: none.
- Goal: make it possible to start contributing within one session on a slow machine.
- Acceptance: tag scoped tasks with the exact package, test command and expected download size; keep at least five open at any time.
- Tests: n/a (process).

### M5d — Git history size

Measured on a local checkout on 2026-12-18: working tree about 61 MB, `.git` about 1 GB (about 970 MB of objects on disk, 24,751 commits). Roughly 685 MB of the on-disk objects belong to paths that no longer exist in HEAD (former `desktop`, `console`, `app`, `opencode`, `sdk` packages, videos, an `.exe` and compiled binaries). `models-dev/snapshot.txt` has 76 revisions of about 10 MB each but only about 14 MB on disk. These are estimates; NC-038 must replace them with a measured result.

#### [NC-038](https://github.com/NautaCloud/nautacode/issues/41) — Decide and, if approved, prepare a git history rewrite to drop removed paths
- Labels: `area:efficiency`, `priority:P1`, `needs-design`; dependency: decision on upstream sync strategy (see Goal).
- Goal: shrink the full clone (estimated from about 970 MB to about 280 MB) without harming collaboration. This is a **decision issue first, implementation second.** A rewrite changes every commit hash, breaks clean merges with `anomalyco/opencode`, requires a force-push and invalidates forks, branches, open PRs and SHA links. Do not implement unless maintainers explicitly decide NautaCode will stop syncing merges from upstream, or accept the cost of maintaining the divergence.
- Acceptance: (1) record the decision and rationale in `docs/UPSTREAM.md`; (2) if approved, run `git filter-repo` on a throwaway clone with a documented path list, report the measured pack size before/after and verify that HEAD's tree is byte-identical; (3) back up the original repository before any force-push; (4) never force-push or alter branch protections without explicit maintainer approval; (5) document how contributors re-clone, with a fixed date and the old/new HEAD hashes; (6) keep `upstream` as a remote and document how future upstream changes are brought in.
- Tests: tree-identity check between old and new HEAD; build and package tests pass on the rewritten clone; no secrets or large binaries remain in history (scan).

#### [NC-039](https://github.com/NautaCloud/nautacode/issues/42) — Stop versioning the generated models snapshot, or make it cheap to update
- Labels: `area:efficiency`, `priority:P2`, `needs-design`; depends on NC-032.
- Goal: avoid adding about 10 MB to history on each update of `packages/core/src/models-dev/snapshot.txt` (76 revisions so far).
- Acceptance: evaluate generating the snapshot at build time or fetching it on demand versus keeping it tracked; must keep offline operation (the bundled snapshot is used when there is no network) and reproducible builds; no breaking of upstream compatibility; record the size effect on the binary and on history, noting that disk savings in the existing history are small (estimated about 14 MB) because Git already compresses revisions.
- Tests: build with and without network; first run offline; snapshot refresh failure falls back to the bundled copy.

#### [NC-041](https://github.com/NautaCloud/nautacode/issues/43) — Add a CI guard against large or binary files in PRs
- Labels: `area:efficiency`, `area:testing`, `priority:P1`; depends on NC-031; audit inherited workflows before enabling.
- Goal: stop history from growing again with videos, executables and compiled binaries.
- Acceptance: a CI check that fails a PR adding files over a configurable size (for example 1 MB) or common binary/media extensions, with an allowlist for intentional assets such as `assets/branding/`; clear message in English and Spanish; does not run on forks with secrets; documented in `CONTRIBUTING.md`.
- Tests: PR fixtures with an oversized file, an allowlisted logo and a normal change.

### Validation

#### NC-040 (dropped for now, not published) — Interview Cuban developers to validate priorities
- Labels: `documentation`, `priority:P0`; dependency: none.
- Goal: confirm real constraints (connection type, data caps, hardware, power, payment and access limits) before building M5.
- Acceptance: short Spanish questionnaire, 5–10 interviews, anonymized summary published; findings may reorder or drop M5 items. No claims about commercial availability in Cuba without evidence.
- Tests: n/a (research).
