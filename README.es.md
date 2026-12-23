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

**NautaCode** es un agente de programación con IA, gratuito y de código abierto, para tu terminal. **Hecho para seguir adelante** (*Built to keep going*).

Explora un repositorio, modifica archivos y ejecuta pruebas sin salir de tu entorno de trabajo. El agente y sus herramientas se ejecutan en tu equipo; solo la decisión del siguiente paso la toma un modelo remoto. NautaCode es un fork independiente de [OpenCode](https://github.com/anomalyco/opencode), pensado para quienes programan en Cuba y en cualquier lugar donde la conexión es inestable, los datos son caros o se va la luz.

## Instalar

NautaCode `0.1.0-rc.1` es una versión candidata, publicada en npm. Necesitas Node.js y npm (el paquete no declara una versión mínima; se probó con Node.js 26).

```sh
npm install -g @nautacloud/nautacode
nautacode --version
nautacode
```

npm descarga el programa para tu plataforma (de 57 a 73 MB, [docs/size.md](docs/size.md)). Si la descarga se corta, vuelve a ejecutar el comando. Para una máquina sin internet, mira [docs/install-offline.md](docs/install-offline.md). NautaCode nunca busca actualizaciones por sí solo; para actualizar, vuelve a ejecutar el comando de instalación ([docs/updates.md](docs/updates.md)).

| Plataforma | Estado |
|---|---|
| macOS arm64 | Instalada desde npm y ejecutada (`--version`, `doctor`, `--help` en español) |
| Linux x64, Windows x64 | Instaladas y ejecutadas en las pruebas de CI de la versión |
| macOS Intel, Linux arm64, musl, Windows arm64, variantes `-baseline` | Publicadas, **sin ejecutar**. Si alguna no arranca, abre una issue con la salida de `nautacode doctor` |

Los archivos se verifican con sumas SHA-256 pero no están firmados, así que macOS (Gatekeeper) o Windows (SmartScreen) pueden mostrar una advertencia la primera vez.

## Tu primera sesión

1. Ejecuta `nautacode` en la carpeta de tu proyecto.
2. Escribe `/connect` y sigue las instrucciones de tu proveedor; luego `/models` para elegir un modelo. NautaCode funciona con proveedores remotos compatibles; **NautaCloud AI todavía no está disponible** ([docs/nautacloud.md](docs/nautacloud.md)).
3. Describe la tarea y los límites. Por ejemplo:

   > Busca dónde se carga la configuración y explícalo. No modifiques ningún archivo.

4. Revisa las solicitudes de permisos antes de aprobarlas. Si pides cambios, comprueba los archivos modificados y el resultado de las pruebas.

Usa `/new` para empezar otra tarea, `/sessions` para abrir una conversación guardada y `/help` para ver los comandos. Si algo no conecta, ejecuta `nautacode doctor --url https://tu-proveedor.example`.

## Hecho para una mala conexión

El modelo corre de forma remota, así que sin conexión el agente no puede decidir su siguiente paso. Esto es lo que hace NautaCode para que una caída te cueste lo menos posible:

- **Sigue adelante cuando se cae el enlace.** Reintenta las solicitudes fallidas con espera creciente y, mientras el proveedor no responde, sigue intentando una hora por defecto ([docs/retries.md](docs/retries.md), [docs/offline-queue.md](docs/offline-queue.md)). Las sesiones se guardan en tu equipo y se retoman tras un fallo o un reinicio ([docs/design/execution-journal.md](docs/design/execution-journal.md)).
- **Te avisa cuando un reintento puede costar dinero** y nunca ejecuta una llamada a herramienta que llegó incompleta. Un comando que estaba corriendo cuando el programa se detuvo no se repite sin tu confirmación ([docs/interrupted-responses.md](docs/interrupted-responses.md)).
- **Te ayuda a gastar menos datos y dinero.** Un medidor de datos con pausa opcional ([docs/transfer.md](docs/transfer.md)), presupuestos por tarea y una pregunta antes de una solicitud cara ([docs/budgets.md](docs/budgets.md)), salidas de herramientas más cortas en el modo de poco ancho de banda y, de forma opcional, ocultar credenciales antes de que una solicitud salga de tu equipo ([docs/secrets.md](docs/secrets.md)).
- **Diagnostica la red.** `nautacode doctor` distingue problemas de DNS, proxy, certificado, reloj y disco ([docs/network.md](docs/network.md)).
- **Habla español.** Define `NAUTACODE_LANG=es` para la interfaz y la ayuda de los comandos ([docs/language.md](docs/language.md)).
- **Es discreto.** Sin telemetría ni búsqueda de actualizaciones; el único tráfico va al proveedor que configures ([docs/outbound-traffic.md](docs/outbound-traffic.md)).

La guía completa es [docs/es/conexion-inestable.md](docs/es/conexion-inestable.md) ([in English](docs/low-connectivity.md)). También lista lo que **no** está disponible: reanudar una respuesta cortada del modelo, ejecutar herramientas sin conexión y sin el modelo, y una integración completa con NautaCloud AI.

## Privacidad y costos

Los archivos y el historial de sesiones se quedan en tu equipo. Tu proveedor recibe tus solicitudes y puede recibir fragmentos de código y salidas de comandos; evita incluir credenciales en la conversación. NautaCode no requiere suscripción y tu proveedor puede cobrar por las solicitudes al modelo, incluidos los reintentos.

NautaCode está pensado para convivir con OpenCode: tiene su propio comando, configuración y almacenamiento. Si también usas OpenCode, ejecuta NautaCode desde una cuenta de usuario separada por precaución.

## Contribuir

Para trabajar en el código necesitas Git y la versión de Bun indicada en el campo `packageManager` de [package.json](package.json).

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production   # quita --production para ejecutar las pruebas
bun run dev "$PWD"
```

`--depth 1` omite el historial (27 MB en lugar de 1 GB) y `--production` omite las herramientas de desarrollo (380 MB en lugar de 1,2 GB). Lee la [guía de contribución](CONTRIBUTING.md) (se aceptan aportes en español e inglés) y la [política de seguridad](SECURITY.md) para reportar una vulnerabilidad. La planificación está en [ROADMAP.md](ROADMAP.md) y en `docs/maintainer/`.

## Licencia

NautaCode se distribuye bajo la [licencia MIT](LICENSE) y conserva los avisos de copyright originales de OpenCode.
