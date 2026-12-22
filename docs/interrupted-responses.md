# When a response is cut off / Cuando se corta una respuesta

What happens to a model response that stops arriving halfway (NC-007), read from the code and its tests on 2026-12-21. Most of it already worked in the inherited runner; this page records it so it is not lost and lists what is **not** done.

Que pasa cuando una respuesta del modelo se corta a la mitad: el texto recibido se conserva, una llamada a herramienta incompleta nunca se ejecuta, y el turno se reintenta; no hay reanudacion exacta de la respuesta.

## What happens / Lo que ocurre

| Situation | Result | Where it is tested |
|---|---|---|
| Stream fails after some **text or reasoning** | The received text stays in the session, marked as an error finish. | `verifyPartialFlushOnFailure` in `core/test/session-runner.test.ts` |
| Stream fails while a **tool call's input** is still arriving | The call is settled as failed and **never runs**: partial JSON is not executable. | same helper, kind `tool input` |
| The user interrupts, or the process stops, mid-stream | Received fragments are flushed as `Step interrupted`; an unfinished call is failed (`Its input was incomplete, so it did not run.`). | `verifyPartialFlushOnInterruption` |
| Restart with a call that was **running** | The call is failed with "effects are unknown, check state"; repeating it asks for confirmation. | `docs/design/execution-journal.md`, `core/test/interrupted-repeat.test.ts` |
| The connection drops and the error is retryable | A retry starts a **new** assistant message; the cut one stays as history. The message says a retry can be charged again. | `core/test/model-retry-http.test.ts`, `core/test/session-runner-retry.test.ts` |
| Replaying the event log (restart, duplicate events) | The projection rebuilds the same session. | `replaySessionProjection` in `core/test/session-runner.test.ts` |
| A turn that was still running at restart | It is resumed by the restart sweep, at most 10 times, then ended with an error. Not covered by a dedicated test of a completed response being left alone (read from the code only). | `core/src/session/execution/restart.ts` |

## What is not done / Lo que no esta hecho

- **No resume of the provider's response.** A standard SSE stream cannot be continued, and no provider NautaCode talks to is known to offer it here, so a cut response is **re-requested from the start**. The tokens already received are paid for and are not reused for the new answer. Do not expect an exact continuation.
- **No attempt identity of its own.** Attempts are counted in the retry events (`attempt`), but there is no stored request id that lets you tell a provider "this is the same request"; without provider support it would not prevent a second charge.
- **The retry-or-keep choice is optional and off by default.** By default the automatic retry decides. With `NAUTACODE_ASK_ON_CUT=1`, a cut answer that already put text or a call on screen asks first: yes retries (the answer starts again and may be charged again), no keeps what arrived, ends the step with the error and requests nothing more. Automatic acceptance (`--auto`) and a blanket `allow` do not answer it; with nobody present the partial is kept. A cut before anything arrived still retries without asking, since there is nothing to keep. Tested in `core/test/cut-guard.test.ts` and a runner scenario. What changed on 2026-12-22: when a connection is lost while the answer was arriving, the retry line now says `The response was cut off. What arrived is kept above; a retry starts the answer again.` (English and Spanish).
- **Not exercised end to end on the wire for tool calls.** The wire test (`model-retry-http.test.ts`) covers the cut and the retry decision; "the call never runs" is proven at the runner level with a fake stream, not through a real socket.

These are the reason NC-007 is not closed. Closing it needs a provider that supports resuming, or a product decision to offer keep-or-retry in the UI.
