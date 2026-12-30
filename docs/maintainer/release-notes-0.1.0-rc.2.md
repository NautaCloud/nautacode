# NautaCode 0.1.0-rc.2 (release candidate)

Draft, not published. Borrador, sin publicar.

## New / Nuevo

- **NautaCloud AI** is built in as a provider (`nautacloud/ergo`). It is paid apart from the NautaCloud plans and needs account approval: <https://docs.nautacloud.net/ai>.
- NautaCode's own wordmark, name and theme.

## Fixed / Corregido

- `nautacode run` now fails with exit code 1 and says why when a task budget is reached or a cost, data or outage question is declined. Before, it ended silently with code 0.
- The quota hint no longer says there is no credit left when the cause is a missing permission or subscription.

## En espanol

- **NautaCloud AI** viene incluido como proveedor. Se paga aparte de los planes y requiere que aprueben tu cuenta.
- Marca, nombre y tema propios.
- `nautacode run` ahora termina con codigo 1 y explica por que al agotar el presupuesto o rechazar una pregunta de costo, datos o conexion.

## Upgrade / Actualizar

```bash
npm install -g @nautacloud/nautacode@next
```

Sessions and configuration from `0.1.0-rc.1` keep working (checked on macOS arm64). Las sesiones y la configuracion de `rc.1` siguen sirviendo (comprobado en macOS arm64).

## Not covered / Sin cubrir

- NautaCloud AI was run against the real service on macOS arm64 only.
- The subscription and remaining credits are not shown in NautaCode: check the dashboard.
- The binaries are not code signed.
