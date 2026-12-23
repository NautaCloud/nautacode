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

**NautaCode** es un agente de programación con IA, gratuito y de código abierto. Desde la terminal puedes explorar un repositorio, modificar archivos y ejecutar pruebas sin salir de tu entorno de trabajo.

Es un fork independiente de [OpenCode](https://github.com/anomalyco/opencode), pensado para quienes programan en Cuba y en otros lugares donde la conexión es inestable o los datos son caros. El agente y sus herramientas se ejecutan en tu equipo. Para decidir el siguiente paso, el agente consulta un modelo remoto.

## Qué puedes hacer con NautaCode

- **Entender un proyecto.** Pídele que siga una llamada entre archivos, localice las pruebas de una función o te explique un error.
- **Editar código.** Define qué archivos puede cambiar y revisa el resultado con `git diff`.
- **Comprobar una solución.** Pídele que ejecute una prueba concreta y explique el resultado antes de hacer más cambios.
- **Organizar el trabajo.** Guarda el contexto de cada tarea en una sesión distinta y vuelve a ella desde la terminal.
- **Elegir el modelo.** Conecta un proveedor remoto compatible y selecciona un modelo al que tengas acceso.

## Cómo empezar

### Instalar

NautaCode `0.1.0-rc.1` es una versión candidata y está publicada en npm. Necesita Node.js 18 o superior y npm.

```sh
npm install -g @nautacloud/nautacode
nautacode --version
nautacode
```

El comando es `nautacode`. npm descarga el programa para tu plataforma (de 57 a 73 MB aproximadamente, ver [docs/size.md](docs/size.md)); si la descarga se corta, vuelve a ejecutar el comando. Para una máquina sin internet, mira [docs/install-offline.md](docs/install-offline.md). NautaCode no busca actualizaciones por sí solo ([docs/updates.md](docs/updates.md)).

Lo que se ejecutó con los paquetes ya publicados: la instalación, `nautacode --version`, `nautacode doctor` y la ayuda en español (`--help`) en macOS arm64 (Apple silicon). Linux x64 y Windows x64 se instalaron y ejecutaron en las pruebas de CI de la versión. Las demás plataformas (macOS Intel, Linux arm64, musl, Windows arm64 y las variantes `-baseline`) están publicadas, pero no se ejecutaron; si alguna no arranca, abre una issue con la salida de `nautacode doctor`.

### Ejecutarlo desde el código fuente

Usa esta vía si quieres contribuir. Necesitas Git, la versión de Bun indicada en el campo `packageManager` de [package.json](package.json) y conexión para descargar las dependencias.

> [!IMPORTANT]
> Si también usas OpenCode, ejecuta NautaCode desde una cuenta de usuario separada. Ambos programas pueden compartir rutas de configuración y almacenamiento.

### Abrir un proyecto

Desde la raíz del repositorio de NautaCode, instala las dependencias y abre el proyecto en la terminal.

```sh
git clone --depth 1 https://github.com/NautaCloud/nautacode
cd nautacode
bun install --frozen-lockfile --production
bun run dev "$PWD"
```

`--depth 1` omite el historial de Git (unos 27 MB en lugar de 1 GB) y `--production` omite las herramientas de desarrollo, lo que deja unos 380 MB de dependencias en lugar de 1,2 GB. Quita `--production` solo si vas a contribuir código.

Para trabajar en otro proyecto, ejecuta `bun run dev "/ruta/absoluta/al/proyecto"` desde la carpeta de NautaCode.

### Primera sesión

1. Escribe `/connect` en la interfaz de NautaCode y sigue las instrucciones de tu proveedor.
2. Usa `/models` para elegir un modelo.
3. Describe la tarea y los límites que quieres que respete el agente. Por ejemplo, si abriste el repositorio de NautaCode, prueba con esta petición.

   > Sigue el recorrido de `bun run dev` desde package.json hasta la interfaz de terminal. Indica los archivos que intervienen y qué hace cada uno. No modifiques nada.

4. Revisa las solicitudes de permisos antes de aprobarlas. Si pides cambios, comprueba los archivos modificados y el resultado de las pruebas.

Usa `/new` para empezar otra tarea, `/sessions` para abrir una conversación guardada y `/help` para consultar la ayuda.

## Conexión, privacidad y costos

Los archivos y el historial de sesiones se guardan en tu equipo. El proveedor recibe tu solicitud y puede recibir fragmentos de código y salidas de comandos. Evita incluir credenciales o datos sensibles. Para reducir el volumen de datos que envías, indica qué archivos o pruebas son relevantes y pide solo las líneas del registro que expliquen el fallo.

**Si pierdes la conexión**, puedes seguir editando los archivos por tu cuenta. El agente necesita conexión para obtener nuevas respuestas. Antes de repetir una operación, comprueba qué cambios se guardaron y si el último comando terminó, especialmente si podía afectar a un servicio externo.

NautaCode no requiere suscripción. Tu proveedor puede cobrar por las solicitudes al modelo, incluidos los reintentos.

## Comunidad y licencia

Aceptamos contribuciones en español e inglés. Consulta la [guía de contribución](CONTRIBUTING.md) o la [política de seguridad](SECURITY.md) para informar de una vulnerabilidad.

NautaCode se distribuye bajo la [licencia MIT](LICENSE) y conserva los avisos de autoría de OpenCode.
