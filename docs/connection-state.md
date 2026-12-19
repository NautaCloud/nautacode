# Connection state / Estado de la conexion

NautaCode tracks whether it can reach each model provider and publishes the server event `connection.state.changed` when that changes (NC-005). It is inferred from real requests: there is no background polling, so it costs no bandwidth. The TUI does not display it yet (NC-017).

NautaCode registra si puede alcanzar a cada proveedor de modelos y publica el evento `connection.state.changed` cuando cambia (NC-005). Se deduce de las solicitudes reales: no hay sondeo en segundo plano, asi que no gasta ancho de banda. La TUI aun no lo muestra (NC-017).

| State | Meaning | Enters when |
|---|---|---|
| `healthy` | Requests reach the provider | Start; the provider answers |
| `degraded` | A request could not connect or timed out | 1 or 2 connectivity failures in a row |
| `disconnected` | The provider is unreachable | 3 connectivity failures in a row, or any failure while `recovering` |
| `recovering` | The provider answered after a disconnection | 1 answer after `disconnected`; 2 answers return to `healthy` |

## What counts as a connection problem

Only a failure to connect and a timeout (`Network` and `Timeout` reasons). Everything else means the provider **answered**, so the state does not degrade: authentication, quota, rate limit, bad request, provider and model errors, and certificate failures (the host was reached; see `docs/network.md`). A failed sign-in is therefore never shown as "no network".

## Event

`connection.state.changed` carries `provider`, `state`, `previous` and `consecutiveFailures`. One event is published per change, not per request. State is kept in memory per provider and is not persisted across restarts.

## Limits

- It is observed from model requests only: with no requests there is no update, and a provider that has not been used shows `healthy`.
- Thresholds (3 failures, 2 answers) are defaults in code; no user setting exists yet.
- Cancelling a request is not recorded.
- Covered by `packages/core/test/connection-state.test.ts` (14 tests, no network). The wiring into the session runner has no dedicated end-to-end test yet.
