# Messages sent without a connection / Mensajes enviados sin conexion

What happens to a prompt you send while the provider cannot be reached (NC-008), read from the code on 2026-12-19. Short version: **it is saved and retried, not queued as a separate list**, and there is no "hold until I say so" mode yet.

Que pasa con un mensaje que envias cuando no se puede alcanzar al proveedor: se guarda y se reintenta; no hay una lista aparte ni un modo de "esperar hasta que yo diga".

## What exists today / Lo que existe hoy

| | |
|---|---|
| **Saved on disk** | Every message you send is stored in the local database before anything is sent, together with the session. It survives closing the terminal, a crash or a restart (`core/src/session/inbox.ts`, `SessionInboxTable`). |
| **Retried while offline** | If the provider is unreachable (no DNS, no route) the turn keeps retrying for **1 hour by default**, with gaps of at most 30 seconds. Set `NAUTACODE_OFFLINE_WAIT_MINUTES` (1 to 1440) to change it. After that the turn ends with an error and your message stays in the history. Details: `docs/retries.md`. |
| **Messages typed meanwhile** | A message sent while the agent is busy (including while it waits to reconnect) goes to the session's inbox as a queued or steering message, in order, and is delivered when the turn allows. The inbox can cancel a pending message and change its delivery between queue and steer; whether the terminal UI exposes both controls was not checked. |
| **After a restart** | A turn that was running when the process died is resumed by the server on its next start (at most 10 times per turn), and starts retrying again if the link is still down. |
| **Visible** | The retry line shows the attempt and the time of the next one, and the connection notice shows `disconnected` (`docs/connection-state.md`). |

`NAUTACODE_OFFLINE_WAIT_MINUTES` must be set for the process that runs the background server, like the other variables (`nautacode service set env`, see `docs/budgets.md`). The value is read when a turn starts waiting; an invalid value keeps the default of one hour. Tested in `packages/core/test/session-runner-retry.test.ts`.

## What does not exist / Lo que no existe

- **A hold mode that is on by default.** It exists, but it is off: see "Hold after a long outage" below.
- **A full staleness check.** NautaCode does not compare files. What it does: when a connection that was down for **five minutes or more** comes back, the session shows `You were offline for N minutes. Files may have changed since your last message; check before the agent continues.` (English and Spanish, shown for five minutes). The five minutes is a judgment, the reminder only sees outages this window watched, and it does not stop the agent from continuing.
- **Edit and reorder of a pending message.** Cancel and resend is the way to change one.
- **Waiting beyond a day**, or surviving a day-long outage without the process being restarted by something.
- **Running anything while offline.** The agent cannot decide the next step without the model, so nothing runs by itself during the wait (#11).

## Hold after a long outage / Retener tras una caída larga

`NAUTACODE_HOLD_AFTER_MINUTES=<minutes>` (a number above 0; unset or invalid leaves it off) asks before the pending request is sent once the provider has been unreachable for that long. The question says how long it was down and that files may have changed since you wrote your message; yes sends it, no ends the turn with `request.declined` and sends nothing.

- It asks **once per outage**. An outage ends only when the provider has answered twice (healthy again), so a request that goes through and then fails again soon after is still the same outage and does not ask again.
- The question is asked on the retry that follows the wait, **before** it is sent, so the connection may already be back. A yes while the link is still down just lets the retries continue.
- Automatic acceptance (`--auto`, the terminal UI's auto-accept mode) does not answer it, and a blanket `allow` does not either (like the other safeguards, `docs/budgets.md`). With nobody present the request is not sent.
- It knows only outages this process saw, and it compares no files: it asks, it does not check. Set it where the server runs, like the other variables.

Tested in `packages/core/test/hold-guard.test.ts`, the outage clock in `connection-state.test.ts` and a runner scenario that drives eight failed attempts with the test clock.
