# Execution journal and crash recovery (NC-009, NC-010) / Journal de ejecucion y recuperacion

Status: design and findings, 2026-12-19. This document records what the inherited code **already** does (read from the source and its tests, not assumed), the crash windows that remain, and what NautaCode changed or still has to do. It claims nothing as available that is not listed under "Implemented".

Estado: diseno y hallazgos. Registra lo que el codigo heredado **ya** hace (leido del codigo y sus tests), las ventanas de crash que quedan y lo que NautaCode cambio o falta por hacer.

## 1. The journal already exists

NC-009 asked for a durable record of agent operations, "extending upstream persistence, not duplicating the database". The session event log is that record:

| NC-009 requirement | What exists | Where |
|---|---|---|
| Durable operation IDs | Every tool call has a stable `id` carried by all its events | `schema/src/session-event.ts` (`Tool.Input.Started`, `Called`, `Success`, `Failed`) |
| Lifecycle states | `streaming` (input arriving), `running` (called), then `success` or `failed` | session message projection |
| Persist before executing | A local tool starts only after its `Tool.Called` publication completes | `core/src/session/runner/step.ts` ("A local execution starts only after its Tool.Called publication completes") |
| Commit result after executing | `Tool.Success` / `Tool.Failed` events | same |
| Interrupted operations discoverable on restart | Execution claims are written at turn start and released only by a terminal event; boot sweeps resume orphaned turns, at most 10 times per turn | `core/src/session/execution/restart.ts` |
| Settle what was left running | `settleStaleToolCalls` fails every tool still `streaming` or `running` before the model continues | `core/src/session/runner/llm.ts` |
| Session isolation | Events are sequenced per session aggregate | `core/src/bus.ts` |
| Migrations | Drizzle migrations | `core/src/database/migration*.ts` |

A second journal would only add a way for the two to disagree, so none was added.

## 2. Crash windows

A tool call has side effects the journal cannot make atomic with its own commit. The windows, in order:

| # | Process dies... | Journal says | Reality | What recovery does |
|---|---|---|---|---|
| W1 | while the tool input is still streaming | `streaming` | **Nothing ran** | Fails the call: "Its input was incomplete, so it did not run." |
| W2 | after `Tool.Called` committed, before or during execution | `running` | Possibly nothing, possibly part of it | Fails the call; the model is told its effects are unknown |
| W3 | after the tool finished, before `Tool.Success` committed | `running` | **It completed** | Identical to W2: the journal cannot tell them apart |
| W4 | while `Tool.Success` commits | committed or not | W3 or fully recorded | SQLite commits atomically, so it is W3 or recorded |
| W5 | power is cut (not just the process) | the last commits may be missing | Whatever really happened | See section 3 |

W2 and W3 are indistinguishable by construction. **NautaCode does not claim exactly-once execution for arbitrary commands.** Recovery is at-least-once: a resumed turn may re-issue a call, and `restart.ts` says so itself ("not repeated external side effects after a crash").

## 3. Power loss: the database was not durable enough

The inherited setup was `journal_mode = WAL` with `synchronous = NORMAL`. In that mode a power cut or operating-system crash does not corrupt the database, but it can **roll back the most recent committed transactions**. That is W5 in its worst form: the tool ran, and the `Tool.Called` that should have been recorded before it was not.

Measured on 2026-12-19 on an Apple SSD (Bun's SQLite, 400-byte rows, one transaction per commit):

| Setting | Cost per commit |
|---|---|
| `NORMAL` (before) | 0.022 ms |
| `FULL` | 0.050 ms |
| `FULL` + `fullfsync` (macOS) | 0.290 ms |

An agent session commits a few events per tool call, so even a slow spinning disk (about 10 ms per sync) stays well within what a person waits for. Not measured: spinning disks, Windows, Linux, or a real power cut.

## 4. Implemented in this change

1. **`synchronous = FULL` by default**, plus `fullfsync` on macOS. `NAUTACODE_DB_SYNCHRONOUS=normal|full|extra` selects it; an unknown value falls back to `full`, never to a weaker mode. Tests: `core/test/database.test.ts`, `core/test/database-snapshot.test.ts`.
2. **The interrupted-tool message now says what is known.** A call interrupted while `running` tells the model "It was running when the process stopped, so its effects are unknown. Check the current state (files, processes, services) before running it again." A call interrupted while `streaming` says it did not run. Before, both read only "Tool execution interrupted". Tests: `core/test/session-runner.test.ts`.

## 5. Not done (what NC-010 and NC-011 still need)

- **A guard against re-running unknown-effect commands.** After a restart the model may issue the same call again. It then goes through the normal permission check, so a user who allows that command automatically gets no extra confirmation. Proposed: remember the interrupted calls (name and input) of a turn and force an `ask` for an identical call, whatever the allow rules. Needs a decision on how long to remember and where to store it.
- **Atomic file writes.** `core/src/file-write.ts` does not use a temporary file and rename. Whether a half-written file can result from a power cut is not tested.
- **Verified checkpoints.** The workspace snapshot and revert features exist (`Snapshot`), but they were not checked against a crash in the middle of a write.
- **Detecting manual changes between the crash and the resume** and non-Git projects (NC-010 acceptance).
- **Offline batches** (NC-011): executing already-approved local calls while the provider is unreachable. It depends on all of the above and on a design for which calls are "complete and approved" when the connection drops.
- **A fault test that kills the process between `Tool.Called` and the tool's side effect** using the harness from NC-016 (`docs/testing-faults.md`).
