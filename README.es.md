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

Funciona con proveedores remotos compatibles. NautaCloud AI todavía no está disponible.

[Contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · Licencia MIT, con los avisos de copyright de OpenCode.
