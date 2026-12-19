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
