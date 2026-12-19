# NautaCode roadmap

Items are planned unless an issue says otherwise. No resilience milestone (M2) is implemented yet. Done so far: `nautacode doctor`, proxy and certificate documentation and tests, the large-file CI guard, the PR size report, bilingual templates, a contributor setup guide and the npm release pipeline (not yet published). See [docs/maintainer/implementation-plan.md](docs/maintainer/implementation-plan.md) for the status of each issue. There are no promised release dates.

## M1 — NautaCloud integration

- [NC-001 — Add a native NautaCloud remote inference provider](https://github.com/NautaCloud/nautacode/issues/1)
- [NC-002 — Implement NautaCloud sign-in and secure credential management](https://github.com/NautaCloud/nautacode/issues/2)
- [NC-003 — Display account plan, model catalog and remaining credits](https://github.com/NautaCloud/nautacode/issues/3)
- [NC-004 — Add task-level inference budgets and spending controls](https://github.com/NautaCloud/nautacode/issues/4)

## M2 — Resilience

- [NC-005 — Add a provider-aware connection state manager](https://github.com/NautaCloud/nautacode/issues/5)
- [NC-006 — Implement safe retry and reconnection policies](https://github.com/NautaCloud/nautacode/issues/6)
- [NC-007 — Persist and recover interrupted inference attempts](https://github.com/NautaCloud/nautacode/issues/7)
- [NC-008 — Add a persistent offline instruction queue](https://github.com/NautaCloud/nautacode/issues/8)
- [NC-009 — Implement a durable agent execution journal](https://github.com/NautaCloud/nautacode/issues/9)
- [NC-010 — Recover sessions and workspace changes after power loss](https://github.com/NautaCloud/nautacode/issues/10)
- [NC-011 — Add safe offline batch execution for approved local tools](https://github.com/NautaCloud/nautacode/issues/11)

## M3 — Efficiency

- [NC-012 — Add low-bandwidth mode and transfer metrics](https://github.com/NautaCloud/nautacode/issues/12)
- [NC-013 — Optimize local repository context selection](https://github.com/NautaCloud/nautacode/issues/13)
- [NC-014 — Reduce oversized tool outputs and conversation context](https://github.com/NautaCloud/nautacode/issues/14)
- [NC-015 — Improve prompt caching compatibility and token accounting](https://github.com/NautaCloud/nautacode/issues/15)

## M4 — Quality and release

- [NC-016 — Add deterministic network and crash fault-injection tests](https://github.com/NautaCloud/nautacode/issues/16)
- [NC-017 — Add Spanish connectivity and recovery UI copy](https://github.com/NautaCloud/nautacode/issues/17)
- [NC-018 — Document low-connectivity workflows and troubleshooting](https://github.com/NautaCloud/nautacode/issues/18)
- [NC-019 — Establish independent distribution and update channels](https://github.com/NautaCloud/nautacode/issues/19)


## M5 — Cuba developer experience and size

### M5a — Connectivity and installation

- [NC-020 — Add a `nautacode doctor` diagnostic command](https://github.com/NautaCloud/nautacode/issues/23)
- [NC-021 — Support HTTP(S) proxies and restricted networks](https://github.com/NautaCloud/nautacode/issues/24)
- [NC-022 — Provide an offline installation bundle](https://github.com/NautaCloud/nautacode/issues/25)
- [NC-023 — Make updates small, resumable and opt-in](https://github.com/NautaCloud/nautacode/issues/26)
- [NC-024 — Add session data-usage meter and threshold alerts](https://github.com/NautaCloud/nautacode/issues/27)
- [NC-025 — Show a cost and token estimate before long tasks](https://github.com/NautaCloud/nautacode/issues/28)

### M5b — Hardware, privacy and language

- [NC-026 — Add a low-power / low-resource TUI mode](https://github.com/NautaCloud/nautacode/issues/29)
- [NC-027 — Redact secrets before sending context to a provider](https://github.com/NautaCloud/nautacode/issues/30)
- [NC-028 — Document and test the no-telemetry default and outbound traffic](https://github.com/NautaCloud/nautacode/issues/31)
- [NC-029 — Complete Spanish localization of the TUI and CLI](https://github.com/NautaCloud/nautacode/issues/32)
- [NC-030 — Add a guided first-run experience](https://github.com/NautaCloud/nautacode/issues/33)

### M5c — Package and repository size

- [NC-031 — Establish size budgets and a CI size report](https://github.com/NautaCloud/nautacode/issues/34)
- [NC-032 — Audit and slim the shipped binary](https://github.com/NautaCloud/nautacode/issues/35)
- [NC-033 — Reduce contributor install size (platform-specific dependencies)](https://github.com/NautaCloud/nautacode/issues/36)
- [NC-034 — Document a lightweight contributor setup](https://github.com/NautaCloud/nautacode/issues/37)
- [NC-035 — Shrink and relocate large test fixtures](https://github.com/NautaCloud/nautacode/issues/38)
- [NC-036 — Add contributor-friendly issue and PR templates in Spanish](https://github.com/NautaCloud/nautacode/issues/39)
- [NC-037 — Curate `good first issue` tickets with small, self-contained scope](https://github.com/NautaCloud/nautacode/issues/40)

### M5d — Git history size

- [NC-038 — Decide and, if approved, prepare a git history rewrite to drop removed paths](https://github.com/NautaCloud/nautacode/issues/41)
- [NC-039 — Stop versioning the generated models snapshot, or make it cheap to update](https://github.com/NautaCloud/nautacode/issues/42)
- [NC-041 — Add a CI guard against large or binary files in PRs](https://github.com/NautaCloud/nautacode/issues/43)

Implementation order and gates: [`docs/maintainer/implementation-plan.md`](docs/maintainer/implementation-plan.md).
