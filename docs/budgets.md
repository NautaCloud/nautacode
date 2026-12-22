# Task budgets / Presupuestos por tarea

A ceiling on what one task may spend (NC-004). Off unless you set it.

Un tope de lo que una tarea puede gastar. Apagado salvo que lo definas.

```bash
NAUTACODE_TASK_BUDGET_USD=2.50 nautacode          # stop asking the model once $2.50 has been reported
NAUTACODE_TASK_BUDGET_TOKENS=200000 nautacode     # or a token ceiling; both can be set
```

NautaCode keeps a background server. The variable must be set **for the process that runs it**, not only in the terminal you type in; if a server is already running, set it with `nautacode service set env NAUTACODE_TASK_BUDGET_USD 2.50` and then `nautacode service restart` (the command the certificate hint already uses).

## What it does / Que hace

- A **task** is everything since the latest user message. A new message starts a new task with a fresh budget. The count is read from the saved conversation, so it survives a restart.
- Before each model request NautaCode adds up the cost and tokens the provider **reported** for the answers in the task. If a ceiling is reached, no request is made: the task ends with the message `Task budget reached (... ) NautaCode stopped asking the model for more. Send a new message to start another task ...`. The terminal UI adds a Spanish hint line.
- Nothing is reserved or blocked at the provider.

## What it does not do / Lo que no hace

- **It is a "stop asking" rule, not a hard cap.** It is checked between steps, so the step that crosses the ceiling has already happened and can overshoot it, by as much as one step costs. A request in flight is never cut.
- **It uses what the provider reports.** NautaCode has no price list. If a model reports tokens but no cost, a cost budget cannot see that spend (the doc counts such answers as `withoutCost` internally; the message does not mention them yet); use a token budget for those models. If a provider reports nothing, nothing can be enforced. The provider's own billing is authoritative.
- Tokens are the sum of input, output, reasoning and cache read and write tokens, so cached input counts.
- **Subagents** run in their own sessions with their own budget; their spend is not added to the parent's.
- A **steer** message (typed while the agent works) is a user message, so it starts a new task and resets the budget.
- Showing the remaining budget, per-model rates and NautaCloud credits depend on the NautaCloud API (#3), which does not exist yet.

## Tests / Pruebas

`packages/core/test/task-budget.test.ts` (10): parsing, task boundaries, answers with no cost, each ceiling, both, the message, a fresh task. A runner scenario in `core/test/session-runner.test.ts`: after one answer reports 1,000 tokens against a 500-token budget the next step is refused before any request, and a new message asks the model again.


## Confirm before an expensive request / Confirmar antes de una solicitud cara (NC-025)

```bash
NAUTACODE_CONFIRM_ABOVE_USD=0.50 nautacode        # ask when the next request is estimated at $0.50 or more
NAUTACODE_CONFIRM_ABOVE_TOKENS=150000 nautacode   # or by size; both can be set
```

Before each model request NautaCode estimates its **input**: the size of the conversation so far, priced at the model's catalog input rate as if none of it were cached. If the estimate reaches a threshold, you are asked first, for example `about 180,000 input tokens ≈ $0.54 on acme/big, an estimate`. Yes sends the request (and it is not asked again for the retries of that step); no ends the turn without sending anything and says so. The question never becomes a standing rule.

- **It is an estimate and a floor, not a forecast.** It cannot see the answer, the tool calls that follow, or later steps, so a long task costs more than one request's input. Compaction and cached input make the real bill lower or higher.
- **No invented prices.** If the model has no catalog rate the question says `(price unknown)` and a dollar threshold is not applied; use the token threshold for those models.
- Tests: `packages/core/test/cost-guard.test.ts` (13) and a runner scenario where a yes sends the request and a no sends nothing.
- Not done: showing the estimate before every request without a threshold, an estimate for a whole task, and a configuration-file key (it is an environment variable of the server process, like the budget).

## Pause at a data amount / Pausa al llegar a una cantidad de datos

`NAUTACODE_DATA_PAUSE_MB=<megabytes>` (a number above 0; anything else turns it off) asks before the next model request once a session has moved that much data. Set it for the background server like the other variables (`nautacode service set env`, then `restart`).

- The count is the **same one the data line shows** (`docs/transfer.md`): request and response bodies this process sent and received for the session, after decompression, without headers or TLS. It is not what your carrier bills.
- It is checked **before each request**, so one long answer can pass the line before you are asked. The question says how much was moved.
- A yes lets the request go and the next question comes after **another full threshold**, not on every request. A no sends nothing and ends the turn with `request.declined`; send a message again to be asked once more. The question never saves a rule to skip it.
- The count restarts when the process restarts, like the meter. It is per session.
- The warning line (`NAUTACODE_DATA_WARN_MB`) only shows a message; this one stops and asks. They can be used together.

Tested in `packages/core/test/data-guard.test.ts` and a runner scenario. Not covered: the exact look of the question in the terminal UI (it is a normal permission request with action `data_threshold`), and Spanish text for it.

## These questions cannot be switched off by "allow everything" / No las apaga "permitir todo"

The cost question (`expensive_request`), the data question (`data_threshold`), the repeat-an-interrupted-call question (`repeat_interrupted`), the hold-after-outage question (`resume_after_outage`) and the cut-answer question (`retry_after_cut`) are **explicit-only actions**, like publishing an artifact: a blanket `"permission": "allow"` does **not** answer them, so you are still asked. Only an allow rule that names the action turns one off on purpose, and a deny by any pattern still stops the request. They are also marked `required`, so automatic acceptance (`nautacode run --auto` and the terminal UI's auto-accept mode) does **not** answer them either: `--auto` rejects them, which ends the turn without sending the request, and the UI keeps asking. With nobody present (unattended runs) they are denied, so the request is not sent. The repeat question shows the command or the arguments that would run again (bounded, control characters shown as `\xNN`). If you do not want to be asked, do not set the threshold. Found by an automated security review of the data question; tested in `packages/core/test/permission.test.ts`.

## A declined question does not count as the provider answering

When one of these questions (or the task budget) stops a request, nothing was sent, so the connection state no longer records the provider as reached. Before this fix two declines in a row could end an outage and the hold question stopped asking. A runner scenario declines it repeatedly and checks it asks again.
