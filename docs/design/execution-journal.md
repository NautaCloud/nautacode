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

3. **Confirmation before repeating an interrupted call.** After a restart, the calls that were `running` are remembered in memory for that session. If the model issues an *identical* call (same tool, same input, key order ignored), the user is asked first, through the permission system, with the action `repeat_interrupted`. The question saves no rule, is asked once per confirmation, and a refusal ends the call as a declined call. Tools that only read (`read`, `glob`, `grep`, `webfetch`, `websearch`) never ask. Code: `core/src/session/runner/interrupted-repeat.ts`; tests: `core/test/interrupted-repeat.test.ts` (9) and a runner scenario in `core/test/session-runner.test.ts`.

   Limits: it matches identical calls only (a changed flag is a new call); it lives in memory, so a second crash before the model repeats the call loses it (the model still received the "effects unknown" message); the read-only list is by tool name and unknown tools are treated as unsafe; and it asks even if the user has an allow-all rule, because the point is that completion is unknown, not that the command is forbidden.

4. **Atomic file writes.** The local `write` used `fs.writeFile`, which truncates the file and then writes, so an interruption halfway left the user's file empty or cut short. It now writes a private temporary file in the same directory, flushes it, renames it over the original and flushes the directory (`core/src/environment/local.ts`, `writeAtomically`). Permission bits are kept, a symlink is written through, a failed write removes its temporary file and keeps the original. Tests: `core/test/environment-atomic-write.test.ts` (9, including a process killed in the middle of a 200 MB replacement). Limits: it does not keep hard links or the owner of the replaced file; a reader-during-write test guards the property but could not reproduce the old bug here (the window is narrow), so the proof is the design and the failure test, not a reproduction; no real power cut was tested; remote and workspace environments write through their own drivers.

## 5. Not done (decisions and limits when NC-009 and NC-010 were closed)

- **Verified checkpoints.** The workspace snapshot and revert features exist (`Snapshot`), but they were not checked against a crash in the middle of a write. Recovery does not depend on them.
- **Detecting manual changes between the crash and the resume.** NautaCode compares no files. It avoids the harm instead: recovery never rolls the workspace back, so an edit you made meanwhile is not overwritten, a call whose effects are unknown is not repeated without your yes, and after an outage of five minutes or more the session reminds you that files may have changed (`docs/offline-queue.md`). Nothing here needs Git, so non-Git projects behave the same; only the optional snapshot and revert features use it.
- **Offline batches** (NC-011): executing already-approved local calls while the provider is unreachable. It depends on all of the above and on a design for which calls are "complete and approved" when the connection drops.
- **A fault test that kills the process between `Tool.Called` and the tool's side effect** using the harness from NC-016 (`docs/testing-faults.md`).
