<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/anomalyco/opencode"><img src="assets/branding/fork.svg" alt="Fork de OpenCode"></a>
  <a href="package.json"><img src="assets/branding/bun.svg" alt="Bun"></a>
  <a href="packages/cli"><img src="assets/branding/cli.svg" alt="CLI / TUI"></a>
  <a href="packages/cli/src/index.ts"><img src="assets/branding/language.svg" alt="TypeScript"></a>
  <a href="README.md"><img src="assets/branding/docs.svg" alt="Documentación en inglés y español"></a>
  <a href="LICENSE"><img src="assets/branding/licencia.svg" alt="Licencia MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="CONTRIBUTING.md">Contribuir</a>
</p>

**Un agente de programación con IA para tu terminal, hecho para seguir adelante cuando la conexión no.**

Lee tu repositorio, edita archivos y ejecuta pruebas. El agente y sus herramientas corren en tu equipo; solo el modelo es remoto. Fork independiente de [OpenCode](https://github.com/anomalyco/opencode), gratuito y MIT.

## Instalar

```sh
npm install -g @nautacloud/nautacode
nautacode
```

Versión `0.1.0-rc.1` (candidata). Necesita Node.js y npm. Probada en macOS arm64; Linux x64 y Windows x64 en CI; las demás plataformas están publicadas pero sin ejecutar. Sin internet: [docs/install-offline.md](docs/install-offline.md).

## Qué tiene de propio

- **Reintentos seguros:** espera creciente, hasta 1 h si no hay red, y avisa si un reintento puede cobrarse dos veces.
- **Sesiones que sobreviven:** se guardan en SQLite y se retoman tras un fallo o un corte de luz.
- **Nada a medias:** una llamada a herramienta incompleta no se ejecuta, y un comando que corría al detenerse no se repite sin tu permiso.
- **Control de datos y gasto:** medidor de datos con pausa, tope por tarea y pregunta antes de una solicitud cara.
- **Oculta secretos** (11 formatos) antes de enviar. Opcional.
- **`nautacode doctor`:** diagnostica DNS, proxy, certificado, reloj y disco.
- **En español:** `NAUTACODE_LANG=es`.
- **Sin telemetría** ni búsqueda de actualizaciones.

Cada función, con sus variables de ajuste, está en [docs/](docs/).

## Empezar

1. Ejecuta `nautacode` en la carpeta de tu proyecto.
2. `/connect` para elegir el proveedor y `/models` para el modelo.
3. Describe la tarea y revisa los permisos antes de aprobar.

Funciona con proveedores remotos compatibles. NautaCloud AI es uno de ellos, desde la versión `0.1.0-rc.2`: se paga aparte de los planes de NautaCloud y requiere que aprueben tu cuenta ([detalles](docs/nautacloud.md)).

## Configuración para una mala conexión

Un perfil de ejemplo para datos caros; los números son orientativos, ajústalos a tu caso. Cada variable es opcional y se define donde corre el servidor (`nautacode service set env NOMBRE valor` y `nautacode service restart`).

```sh
NAUTACODE_LOW_BANDWIDTH=1        # medidor de datos y salidas de herramientas más cortas
NAUTACODE_DATA_WARN_MB=20        # avisa al pasar de 20 MB en una sesión
NAUTACODE_DATA_PAUSE_MB=50       # pregunta antes de seguir al pasar de 50 MB
NAUTACODE_TASK_BUDGET_USD=2      # no pide más al modelo al llegar a 2 USD por tarea
NAUTACODE_CONFIRM_ABOVE_USD=0.5  # pregunta antes de una solicitud estimada en más de 0.5 USD
NAUTACODE_REDACT_SECRETS=1       # oculta credenciales conocidas antes de enviar
NAUTACODE_LOW_POWER=1            # menos animación y refresco
```

## Comandos útiles

| Comando | Para qué |
|---|---|
| `nautacode doctor --url <proveedor>` | Saber por qué no conecta: DNS, proxy, certificado, reloj, disco |
| `nautacode -c` | Continuar la última sesión |
| `nautacode run "mensaje"` | Un mensaje sin la interfaz completa |
| `nautacode session list` | Ver tus sesiones guardadas |
| `nautacode models` | Ver los modelos disponibles |
| `nautacode service status` | Ver el servidor en segundo plano |

## Preguntas frecuentes

**¿Cuánto cuesta?** NautaCode es gratuito y no pide suscripción. Tu proveedor de modelos puede cobrar por las solicitudes, reintentos incluidos.

**¿Qué proveedores funcionan?** Los remotos compatibles que admite la capa de proveedores heredada de OpenCode. NautaCloud AI viene incluido desde `0.1.0-rc.2`.

**¿Funciona sin internet?** El agente necesita el modelo para decidir cada paso, así que no. Lo que hace NautaCode es esperar, reintentar y retomar la sesión cuando vuelve la conexión, sin perder lo que llevabas.

**¿Se pierde mi trabajo si se va la luz?** Los archivos que el agente escribe se escriben de forma atómica y la sesión queda guardada en disco. Un comando que estaba corriendo no se repite sin tu permiso, porque no se sabe si terminó.

**¿Qué sale de mi equipo?** Tu mensaje y lo que el agente lee o ejecuta, solo al proveedor que configuraste. Sin telemetría. Lista completa en [docs/outbound-traffic.md](docs/outbound-traffic.md).

**¿En qué se diferencia de OpenCode?** Es un fork con el mismo agente, y añade lo de la lista de arriba: reintentos y recuperación pensados para conexiones malas, control de datos y gasto, ocultar secretos, diagnóstico y español.

**¿Puedo usarlo junto a OpenCode?** Sí: tiene su propio comando, configuración y datos. Por precaución, usa una cuenta de usuario distinta.

**¿Y si falla en mi plataforma?** Abre una issue con la salida de `nautacode doctor`. Qué plataformas se ejecutaron está en la sección Instalar.

## Pendiente

- NautaCloud AI: mostrar la suscripción y los créditos que quedan ([docs/nautacloud.md](docs/nautacloud.md)).
- Traducción completa al español: hoy faltan la salida del modelo, los mensajes de los proveedores y la interfaz `mini` ([docs/language.md](docs/language.md)).
- Ejecutar y corregir las plataformas que están publicadas sin ejecutar.

Hoja de ruta: [ROADMAP.md](ROADMAP.md).

## Contribuir

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # quita --production para ejecutar las pruebas
bun run dev "$PWD"
```

Necesita Git y la versión de Bun indicada en [package.json](package.json). Lee la [guía de contribución](CONTRIBUTING.md) (se aceptan aportes en español e inglés).

[Contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · Licencia MIT, con los avisos de copyright de OpenCode.
