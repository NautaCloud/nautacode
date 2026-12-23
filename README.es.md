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

NautaCode lee tu repositorio, edita archivos y ejecuta pruebas desde la terminal. El agente y sus herramientas corren en tu equipo; solo la decisión del siguiente paso viene de un modelo remoto. Es un fork independiente de [OpenCode](https://github.com/anomalyco/opencode), gratuito y MIT, para quienes programan con internet lento, datos caros o cortes de luz.

## Instalar

```sh
npm install -g @nautacloud/nautacode
nautacode
```

Versión actual: `0.1.0-rc.1` (candidata). Necesita Node.js y npm. Probada en macOS arm64; Linux x64 y Windows x64 en CI. Las demás plataformas están publicadas pero sin ejecutar (detalle en [docs/install-offline.md](docs/install-offline.md)).

## Qué añade NautaCode a OpenCode

Todo es opcional salvo lo marcado "por defecto". Las variables se definen donde corre el servidor.

| Área | Qué hace | Ajuste |
|---|---|---|
| **Reintentos** | Hasta 10 reintentos con espera de 2 a 10 s y jitter; respeta `Retry-After` (máx. 15 min). Si el host no responde (DNS, sin ruta) reintenta hasta 1 h (por defecto). Nunca reintenta errores de certificado. | `NAUTACODE_OFFLINE_WAIT_MINUTES` (1–1440) |
| **Cobro doble** | Si la solicitud pudo llegar al proveedor, el reintento avisa de que puede cobrarse otra vez. | por defecto |
| **Durabilidad** | Registro de eventos en SQLite con `synchronous=FULL`; escritura atómica de archivos (temporal, fsync y rename); un turno huérfano se retoma al reiniciar (máx. 10 veces). | `NAUTACODE_DB_SYNCHRONOUS` |
| **Llamadas incompletas** | Una llamada a herramienta cuyo input llegó cortado no se ejecuta; una que corría al detenerse se informa como "efectos desconocidos" y repetirla pide confirmación. | por defecto |
| **Respuestas cortadas** | Marca la respuesta como cortada; opcionalmente pregunta si reintentar o conservar lo recibido. | `NAUTACODE_ASK_ON_CUT` |
| **Estado de conexión** | `healthy`, `degraded`, `disconnected`, `recovering` por proveedor, deducido de solicitudes reales (sin sondeo); aviso tras una caída de 5 min o más, con pausa opcional. | `NAUTACODE_HOLD_AFTER_MINUTES` |
| **Datos** | Medidor de bytes enviados y recibidos por sesión, con aviso y pausa; en modo de poco ancho de banda las salidas de herramientas bajan de 2.000 líneas / 50 KiB a 500 / 16 KiB. | `NAUTACODE_LOW_BANDWIDTH`, `NAUTACODE_DATA_WARN_MB`, `NAUTACODE_DATA_PAUSE_MB` |
| **Costo** | Tope de costo o tokens por tarea; pregunta antes de una solicitud estimada por encima de un umbral (solo con tarifas conocidas). | `NAUTACODE_TASK_BUDGET_USD/TOKENS`, `NAUTACODE_CONFIRM_ABOVE_USD/TOKENS` |
| **Secretos** | Oculta 11 formatos de credenciales (AWS, GitHub, GitLab, npm, Slack, Google, Anthropic, OpenAI, Stripe, JWT, claves privadas) antes de enviar; muestra cuántos y de qué tipo. Mejor esfuerzo. | `NAUTACODE_REDACT_SECRETS`, `NAUTACODE_REDACT_SKIP` |
| **Diagnóstico** | `nautacode doctor [--url] [--json]`: DNS, conexión rechazada, tiempo agotado, TLS, proxy 407, 429, reloj y disco. Soporta `HTTP(S)_PROXY`, `NO_PROXY` y `NODE_EXTRA_CA_CERTS`. | |
| **Privacidad** | Sin telemetría ni búsqueda de actualizaciones; el catálogo de modelos solo se descarga si lo activas; una prueba falla si el CLI contacta un host inesperado. | `NAUTACODE_ENABLE_MODELS_FETCH` |
| **Consumo** | Modo de bajo consumo con menos animación y refresco. | `NAUTACODE_LOW_POWER` |
| **Español** | Interfaz (~900 textos) y ayuda de todos los comandos. | `NAUTACODE_LANG=es` |
| **Distribución** | Binario sin bytecode por plataforma (57–73 MB), paquetes npm con procedencia, sumas SHA-256 e instalación offline desde los `.tgz`. | |

Las preguntas de seguridad (repetir un comando, solicitud cara, pausa de datos, reintento tras un corte) no las responde `--auto` ni un `allow` general. Detalle de cada función en [docs/](docs/).

## Primeros pasos

1. Ejecuta `nautacode` en la carpeta de tu proyecto.
2. `/connect` para elegir tu proveedor y `/models` para el modelo.
3. Describe la tarea y revisa los permisos antes de aprobar.

Funciona con proveedores remotos compatibles. NautaCloud AI todavía no está disponible.

## Más

[Guía de conexión inestable](docs/es/conexion-inestable.md) ([in English](docs/low-connectivity.md)) · [Contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · Licencia MIT, con los avisos de copyright de OpenCode.
