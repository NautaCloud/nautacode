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

## Qué añade a OpenCode

**Aguanta las caídas**
- Si se cae el enlace, reintenta con espera creciente y sigue intentando una hora por defecto.
- Guarda la sesión en tu equipo y la retoma tras un fallo, un reinicio o un corte de luz.
- Nunca ejecuta una llamada a herramienta que llegó incompleta, ni repite un comando que estaba corriendo sin que lo confirmes.
- Te avisa cuando un reintento puede cobrarse otra vez.

**Gasta menos datos y menos dinero**
- Medidor de datos por sesión, con aviso y pausa opcionales.
- Presupuesto por tarea y pregunta antes de una solicitud cara.
- Modo de poco ancho de banda: salidas de herramientas más cortas.
- Oculta credenciales conocidas antes de que una solicitud salga de tu equipo (opcional).

**Te dice qué pasa**
- `nautacode doctor` distingue DNS, proxy, certificado, reloj y disco.

**En español**
- Interfaz y ayuda de comandos: `NAUTACODE_LANG=es`.

**Discreto y ligero**
- Sin telemetría ni búsqueda de actualizaciones: solo habla con el proveedor que configures.
- Convive con OpenCode: comando, configuración y datos propios.
- Descarga de 57 a 73 MB por plataforma, también instalable sin internet.

## Primeros pasos

1. Ejecuta `nautacode` en la carpeta de tu proyecto.
2. `/connect` para elegir tu proveedor y `/models` para el modelo.
3. Describe la tarea y revisa los permisos antes de aprobar.

Funciona con proveedores remotos compatibles. NautaCloud AI todavía no está disponible.

## Más

[Guía de conexión inestable](docs/es/conexion-inestable.md) ([in English](docs/low-connectivity.md)) · [Contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · Licencia MIT, con los avisos de copyright de OpenCode.
