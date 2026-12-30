# Future issue backlog

These 19 proposals were published as issues in the verified NautaCode fork. The issues remain the source of truth for status.


Each entry is a seed for a complete GitHub issue. Expand the implementation notes only after inspecting the actual code and identifying relevant extension points. Include reproducible tests, a clear definition of done, and references to the existing upstream functionality. All issues are community-facing and should be written in English. Add `enhancement` and `help wanted` unless a different type is more appropriate.

### M1 — NautaCloud Integration

#### [NC-001](https://github.com/NautaCloud/nautacode/issues/1) — Add a native NautaCloud remote inference provider
- Labels: `area:integration`, `priority:P0`; dependency: none.
- Goal: integrate NautaCloud as a selectable provider without making it mandatory. Reuse upstream provider abstractions and OpenAI-compatible streaming/tool calling where supported.
- Acceptance: configurable API base URL; secure API-key input; model selection; streaming text and complete tool-call handling; clear errors for unavailable models, authentication and rate limits; existing remote providers continue working. Use mocked/test fixtures until the production API contract is confirmed. No real credentials in tests or logs. No Bedrock access directly from the client and no AWS credentials required.
- Tests: fake endpoint for successful completion, streaming, tool calls, auth failure and malformed response; regression test another remote provider.

#### [NC-002](https://github.com/NautaCloud/nautacode/issues/2) — Implement NautaCloud sign-in and secure credential management
- Labels: `area:integration`, `priority:P1`; depends on NC-001 and confirmed authentication contract.
- Goal: allow users to connect their NautaCloud account and sign out securely.
- Acceptance: use supported browser/device authorization if available, or explicit API-key setup; no invented auth endpoints; tokens stored in OS credential storage when supported or a documented secure local fallback; logout revokes/removes local credentials as appropriate; no secrets displayed or persisted in logs; external providers unaffected.
- Tests: expired/revoked tokens, failed sign-in, sign-out, credential redaction, isolated profiles. No mandatory account for other providers.

#### [NC-003](https://github.com/NautaCloud/nautacode/issues/3) — Display account plan, model catalog and remaining credits
- Labels: `area:integration`, `area:ux`, `priority:P1`; depends on NC-001 and the usage API contract.
- Goal: present the verified NautaCloud AI permission and subscription state, available models and credits in the TUI. AI is paid apart from the plans.
- Acceptance: values come from the provider, show stale/offline state when unavailable, never fabricate balances, and refresh without excessive polling; handle no subscription and exhausted credits gracefully; no separate AI Lite/Max plans in client UI. Model IDs and rates must not be hardcoded before contract confirmation.
- Tests: fixture responses for an active subscription, no subscription, no permission, unavailable API, stale data and exhausted balance.

#### [NC-004](https://github.com/NautaCloud/nautacode/issues/4) — Add task-level inference budgets and spending controls
- Labels: `area:budget`, `priority:P1`; depends on NC-003.
- Goal: prevent unexpected spending on long agent tasks.
- Acceptance: optional user-defined credit or cost ceiling; show estimates as estimates; stop requesting inference when budget or provider balance is exhausted; persist task usage across restarts; resume only when permitted. Server remains authoritative for actual billing and hard account limits; do not promise an exact client-enforced cost cap if the provider lacks reservation or accurate usage metadata.
- Tests: known and unknown token costs, repeated responses, missing usage metadata, restart, limit reached, insufficient credits.

### M2 — Resilience

#### [NC-005](https://github.com/NautaCloud/nautacode/issues/5) — Add a provider-aware connection state manager
- Labels: `area:network`, `priority:P0`; dependency: none.
- Goal: distinguish healthy, degraded, disconnected and recovering connections using request outcomes and bounded provider-specific health checks where available.
- Acceptance: meaningful state changes, no constant polling, configurable timeouts, manual cancellation; authentication, quota and model errors must not be mislabeled as network failure. Expose connection state to TUI via existing events.
- Tests: local fake server, high latency, abrupt disconnect, DNS failure, HTTP 401/429/503, reconnection; no live paid model calls.

#### [NC-006](https://github.com/NautaCloud/nautacode/issues/6) — Implement safe retry and reconnection policies
- Labels: `area:network`, `priority:P0`; depends on NC-005.
- Goal: survive transient provider connection failures without runaway costs or duplicate execution.
- Acceptance: bounded exponential backoff with jitter, honor Retry-After, circuit breaking or equivalent bounded behavior, cancellation; do not retry permanent errors. Distinguish pre-send failure from unknown remote execution; when billing outcome is unknown, surface that a retry may charge again and follow configured approval policy. Never execute partially received tool calls. Use provider idempotency only when documented.
- Tests: repeated timeout, disconnect before/after partial output, ambiguous billing, cancellation, duplicate tool-call IDs, retry budget exhaustion.

#### [NC-007](https://github.com/NautaCloud/nautacode/issues/7) — Persist and recover interrupted inference attempts
- Labels: `area:network`, `area:durability`, `priority:P1`; depends on NC-006, NC-009.
- Goal: retain complete response events and mark incomplete output on interruption.
- Acceptance: store request/attempt identity and received content locally; never treat incomplete structured output as executable; offer explicit retry or provider-supported resume where available. A standard SSE stream is not automatically resumable. No server-side event store, asynchronous inference backend or exact recovery guarantee in this roadmap.
- Tests: disconnect midway through text and tool calls, restart, duplicate events, completed response replay, unsupported resume.

#### [NC-008](https://github.com/NautaCloud/nautacode/issues/8) — Add a persistent offline instruction queue
- Labels: `area:durability`, `priority:P1`; depends on NC-005.
- Goal: accept user instructions without an active network connection.
- Acceptance: locally persisted queued prompts survive process restart; list/edit/cancel/reorder pending prompts; dispatch on reconnection according to explicit user preference and workspace permissions; check repository context has not changed unexpectedly; do not silently submit stale prompts or create duplicate remote requests.
- Tests: queue while offline, restart, cancellation, reconnection, stale project state, duplicate dispatch prevention.

#### [NC-009](https://github.com/NautaCloud/nautacode/issues/9) — Implement a durable agent execution journal
- Labels: `area:durability`, `priority:P0`, `needs-design`; dependency: none.
- Goal: extend existing upstream persistence to record agent operations, tool calls, checkpoints and recovery state. Do not duplicate the upstream database without a concrete reason.
- Acceptance: durable operation IDs and lifecycle states (pending/running/completed/interrupted/failed/unknown); persist before executing, commit results after execution; schema migration and compatibility plan; interrupted operations are discoverable on restart. Explicitly document crash windows between side effects and journal commits. Do not claim exactly-once tool execution for arbitrary external commands.
- Tests: injected process termination before and after state transitions, recovery from incomplete transactions, migration from a fresh NautaCode profile, concurrent session isolation.

#### [NC-010](https://github.com/NautaCloud/nautacode/issues/10) — Recover sessions and workspace changes after power loss
- Labels: `area:durability`, `priority:P0`; depends on NC-009.
- Goal: resume from a verified safe checkpoint following process or machine failure.
- Acceptance: integrate upstream snapshots and local journal; atomic file updates where appropriate; detect manual user changes; verify interrupted operation outcomes before retrying; preserve user edits and avoid destructive rollback. Require confirmation before rerunning unknown-effect shell commands or external deployments.
- Tests: crash during file write, test execution and unknown-effect command; conflicting manual changes; resume without repeating completed operations; non-Git project behavior.

#### [NC-011](https://github.com/NautaCloud/nautacode/issues/11) — Add safe offline batch execution for approved local tools
- Labels: `area:durability`, `area:efficiency`, `priority:P1`, `needs-design`; depends on NC-009, NC-010.
- Goal: continue safe, already-generated local operations when the provider is unreachable.
- Acceptance: execute complete approved tool calls with known dependencies; persist queue and outputs; stop at missing inference, network-dependent actions, unmet prerequisites or permissions. Never synthesize new model decisions offline, bypass permission gates, or execute speculative commands. Prefer existing upstream multi-tool execution mechanisms.
- Tests: independent local file reads/edits/tests, dependency failure, approval required, network-dependent tool, interruption and recovery.

### M3 — Efficiency

#### [NC-012](https://github.com/NautaCloud/nautacode/issues/12) — Add low-bandwidth mode and transfer metrics
- Labels: `area:efficiency`, `area:ux`, `priority:P1`; depends on NC-005.
- Goal: make low-connectivity operation visible and configurable.
- Acceptance: explicit low-bandwidth profile; reduce unnecessary polling and avoid automatic downloads where safe; measure request/response payload bytes with documented scope (not necessarily exact wire bytes); show per-session statistics; no misleading savings claims. HTTP compression only when supported by the provider/client protocol.
- Tests: payload measurement, toggling mode, reconnection, unsupported compression, no additional network calls for metrics.

#### [NC-013](https://github.com/NautaCloud/nautacode/issues/13) — Optimize local repository context selection
- Labels: `area:efficiency`, `priority:P1`; dependency: none.
- Goal: reduce prompt size using local search, file selection and structural parsing where already available.
- Acceptance: prefer relevant snippets to entire files; honor ignore and secret-exclusion rules; invalidate indexes when files change; maintain enough surrounding context for safe edits; no remote indexing service, local embedding model or external vector database. Establish comparative baseline on representative repos.
- Tests: changed files, large repos, ignored files, secrets, unsupported file types, measured context size and task quality.

#### [NC-014](https://github.com/NautaCloud/nautacode/issues/14) — Reduce oversized tool outputs and conversation context
- Labels: `area:efficiency`, `priority:P1`; dependency: none.
- Goal: use upstream compaction and bounded tool output to control context costs.
- Acceptance: preserve critical errors, exit codes and references to full locally stored logs; configurable output limits; do not discard relevant diagnostics or claim local cache removes provider-side token charges. Summaries requiring a remote model must respect connectivity and budget. No server-side delta-context protocol in scope.
- Tests: huge compiler logs, failed test output, compacted history, missing network, tool-call integrity, sensitive-log redaction.

#### [NC-015](https://github.com/NautaCloud/nautacode/issues/15) — Improve prompt caching compatibility and token accounting
- Labels: `area:efficiency`, `area:budget`, `priority:P2`; depends on NC-001.
- Goal: exploit provider-supported cache behavior without introducing new backend dependencies.
- Acceptance: keep stable prompt prefixes where compatible, preserve message/tool ordering, display reported cached/input/output usage only when present; no invented discounts or caching guarantees. Track model-specific feature capability without breaking other providers.
- Tests: provider with/without caching support, missing usage fields, changed prefix, tool schemas, cost-estimation accuracy.

### M4 — Quality & Release

#### [NC-016](https://github.com/NautaCloud/nautacode/issues/16) — Add deterministic network and crash fault-injection tests
- Labels: `area:testing`, `priority:P0`; dependency: none; can be developed in parallel with NC-005 and NC-009.
- Goal: verify real resilience guarantees without live paid API calls or external services.
- Acceptance: reusable local fake inference server and test harness simulating latency, disconnects, partial SSE, duplicate events, throttling, process kills and offline restart. Test assertions cover no silent data loss, no partial tool execution, bounded retries and safe recovery. Integrate with actual upstream testing conventions.
- Tests: document reproducible scenarios and run them in local/CI environments with no production credentials.

#### [NC-017](https://github.com/NautaCloud/nautacode/issues/17) — Add Spanish connectivity and recovery UI copy
- Labels: `area:ux`, `priority:P2`; add `good first issue` once unblocked; depends on NC-005 for connectivity states; coordinate with NC-010 for recovery messages.
- Goal: make new resilience states understandable to Cuban developers.
- Acceptance: English and natural Spanish messages for connected/degraded/offline/recovering, pending action, progress saved and retry-charge warning; use existing localization conventions if present; accessible labels and non-color indicators. No fake UI capabilities.
- Tests: locale selection, fallback, narrow terminal, long translated strings; screenshots or renderer output.

#### [NC-018](https://github.com/NautaCloud/nautacode/issues/18) — Document low-connectivity workflows and troubleshooting
- Labels: `documentation`, `area:ux`, `priority:P2`; add `good first issue` when scoped and unblocked; depends on implemented features being documented, otherwise limit to known constraints and contributor setup.
- Goal: practical bilingual guides for installation, provider setup, connection failures, session recovery and budgets.
- Acceptance: commands verified against an actual build; clear offline limits and potential retry costs; no invented endpoints or unavailable installation packages; include privacy notes and advice for safe recovery.
- Tests: follow instructions from a clean profile and review links; mark future functionality explicitly as planned.

#### [NC-019](https://github.com/NautaCloud/nautacode/issues/19) — Establish independent distribution and update channels
- Labels: `area:testing`, `priority:P1`, `needs-design`; depends on bootstrap and verified release ownership.
- Goal: prepare NautaCode CLI artifacts for supported platforms without interfering with OpenCode.
- Acceptance: distinct package/binary names, independent release metadata and update target; verify registry ownership before publication; build/test macOS, Linux and Windows as supported; checksums and provenance where available; preserve copyright and attribution. Avoid automatic large updates for low-bandwidth users. Publishing/signing requires maintainer approval and verified credentials.
- Tests: installation/uninstallation, version reporting, coexistence with OpenCode, update failure/recovery; use dry-run workflows before publishing.

