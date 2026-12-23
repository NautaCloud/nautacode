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

NautaCode lee tu repositorio, edita archivos y ejecuta pruebas desde la terminal. El bucle del agente y todas las herramientas corren en tu equipo; solo la decisión del siguiente paso viene de un modelo remoto. Es un fork independiente de [OpenCode](https://github.com/anomalyco/opencode), gratuito y MIT, para quienes programan con internet lento, datos caros o cortes de luz. No requiere suscripción: tú aportas un proveedor remoto de modelos compatible.

## Contenido

[Instalar](#instalar) · [Inicio rápido](#inicio-rápido) · [Cómo funciona](#cómo-funciona) · [Qué añade a OpenCode](#qué-añade-nautacode-a-opencode) · [Comandos](#comandos) · [Privacidad](#privacidad-y-qué-sale-de-tu-equipo) · [Plataformas](#plataformas) · [Límites](#lo-que-no-está-disponible) · [Documentación](#documentación) · [Contribuir](#contribuir)

## Instalar

```sh
npm install -g @nautacloud/nautacode
nautacode --version
```

- Versión actual: `0.1.0-rc.1`, una versión candidata. Necesita Node.js y npm (probada con Node.js 26; el paquete no declara una versión mínima).
- npm descarga el lanzador (4 KB) y un paquete para tu plataforma (de 57 a 73 MB). Si la descarga se corta, vuelve a ejecutar el comando.
- Sin internet en la máquina de destino: copia los `.tgz` y comprueba `SHA256SUMS` ([docs/install-offline.md](docs/install-offline.md)).
- NautaCode nunca busca actualizaciones. Para actualizar, vuelve a ejecutar el comando de instalación ([docs/updates.md](docs/updates.md)).

## Inicio rápido

```sh
cd tu-proyecto
nautacode
```

1. `/connect` y elige tu proveedor de modelos; luego `/models` para elegir un modelo.
2. Describe la tarea y sus límites, por ejemplo: *«Busca dónde se carga la configuración y explícalo. No modifiques ningún archivo.»*
3. Revisa las solicitudes de permisos antes de aprobarlas. Si pediste cambios, comprueba los archivos modificados y el resultado de las pruebas.

`/new` empieza otra tarea, `/sessions` abre una guardada y `/help` lista los comandos. Si algo no conecta, ejecuta `nautacode doctor --url https://tu-proveedor.example`. Para español, define `NAUTACODE_LANG=es`.

## Cómo funciona

```
 tu equipo                                           remoto
┌──────────────────────────────────────┐         ┌───────────────────┐
│ interfaz ─ bucle del agente ─ tools  │solicitud│ modelo del        │
│               │             (archivos│────────▶│ proveedor que     │
│   registro SQLite            shell,  │◀────────│ configuraste      │
│   (carpeta de datos)         git…)   │respuesta└───────────────────┘
└──────────────────────────────────────┘
```

Las sesiones, los archivos y la salida de las herramientas se quedan en tu equipo. Cada paso del agente se anota en un registro de eventos SQLite local antes de ejecutarse, y eso es lo que permite retomar una sesión tras un fallo. Un servidor en segundo plano (`nautacode service`) es dueño de las sesiones y la interfaz es su cliente. Sin conexión el agente no puede decidir su siguiente paso: NautaCode espera, reintenta y retoma, pero no finge trabajar sin conexión ([docs/es/conexion-inestable.md](docs/es/conexion-inestable.md)).

## Qué añade NautaCode a OpenCode

Todo es opcional salvo lo marcado "por defecto". Define las variables donde corre el servidor (`nautacode service set env NOMBRE valor` y reinicia).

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

## Comandos

| Comando | Uso |
|---|---|
| `nautacode [directorio]` | Abre la interfaz (`-c` continúa la última sesión, `-s <id>` una sesión concreta, `-p` un prompt, `--auto` aprueba los permisos no denegados) |
| `nautacode run "mensaje"` | Un mensaje sin la interfaz completa |
| `nautacode doctor` | Diagnostica conexión, proxy, certificado, reloj, disco y permisos |
| `nautacode models` | Lista los modelos disponibles |
| `nautacode session` | Lista, exporta, importa y elimina sesiones |
| `nautacode service` | Estado, inicio, parada, reinicio y configuración del servidor en segundo plano |
| `nautacode mcp`, `plugin` | Administra servidores MCP y plugins |
| `nautacode stats` | Estadísticas de uso |

`nautacode --help` y `nautacode <comando> --help` muestran todas las opciones.

## Privacidad y qué sale de tu equipo

Por defecto el único tráfico es la solicitud al proveedor que configures, y lleva tu prompt más lo que el agente lee o ejecuta (fragmentos de código, salida de comandos). Los servidores MCP, la descarga web y los plugins solo contactan hosts que tú configures o pidas. Las solicitudes identifican el programa (`nautacode/<canal>/<versión>`) y un identificador de sesión aleatorio; ya no nombran a OpenCode. La lista completa está en [docs/outbound-traffic.md](docs/outbound-traffic.md). No pongas credenciales en la conversación, o activa el ocultamiento de secretos. NautaCode es gratuito; tu proveedor puede cobrar por las solicitudes al modelo, incluidos los reintentos.

NautaCode tiene su propio comando, configuración y almacenamiento y puede convivir con OpenCode. Si usas ambos, lo más seguro es una cuenta de usuario separada.

## Plataformas

| Plataforma | Estado |
|---|---|
| macOS arm64 | Instalada desde npm y ejecutada (`--version`, `doctor`, `--help` en español) |
| Linux x64, Windows x64 | Instaladas y ejecutadas en las pruebas de CI de la versión |
| macOS Intel, Linux arm64, musl, Windows arm64, variantes `-baseline` | Publicadas, **sin ejecutar**. Si alguna no arranca, abre una issue con la salida de `nautacode doctor` |

Los archivos se verifican con sumas SHA-256 pero no están firmados, así que macOS (Gatekeeper) o Windows (SmartScreen) pueden mostrar una advertencia la primera vez.

## Lo que no está disponible

- **NautaCloud AI** como proveedor: la API sigue en desarrollo ([docs/nautacloud.md](docs/nautacloud.md)). Hoy NautaCode funciona con proveedores remotos compatibles.
- Reanudar una respuesta del modelo desde donde se cortó: una respuesta cortada se vuelve a pedir y puede cobrarse otra vez ([docs/interrupted-responses.md](docs/interrupted-responses.md)).
- Ejecutar herramientas sin conexión y sin el modelo ([docs/offline-batch.md](docs/offline-batch.md)) y la actualización automática ([docs/updates.md](docs/updates.md)).
- Una traducción completa: la salida del modelo, los mensajes de los proveedores y la interfaz `mini` quedan en inglés ([docs/language.md](docs/language.md)).

## Documentación

[Conexiones inestables](docs/es/conexion-inestable.md) ([in English](docs/low-connectivity.md)) · [Reintentos](docs/retries.md) · [Espera sin conexión](docs/offline-queue.md) · [Medidor de datos](docs/transfer.md) · [Presupuestos](docs/budgets.md) · [Secretos](docs/secrets.md) · [Red y proxy](docs/network.md) · [Estado de la conexión](docs/connection-state.md) · [Bajo consumo](docs/low-power.md) · [Tamaños](docs/size.md) · [Idioma](docs/language.md) · [Diario de ejecución](docs/design/execution-journal.md) · [Hoja de ruta](ROADMAP.md)

## Contribuir

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # quita --production para ejecutar las pruebas
bun run dev "$PWD"
```

Necesita Git y la versión de Bun indicada en [package.json](package.json). Lee primero la [guía de contribución](CONTRIBUTING.md) (se aceptan aportes en español e inglés) y la [política de seguridad](SECURITY.md) para reportar una vulnerabilidad.

## Licencia

[MIT](LICENSE). NautaCode conserva los avisos de copyright originales de OpenCode.
