<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center"><strong>Built to keep going.</strong></p>

<p align="center">
  <a href="ROADMAP.md"><img src="assets/branding/version.svg" alt="NautaCode en desarrollo"></a>
  <a href="package.json"><img src="assets/branding/bun.svg" alt="Bun 1.4.4"></a>
  <a href="LICENSE"><img src="assets/branding/licencia.svg" alt="Licencia MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="ROADMAP.md">Hoja de ruta</a> · <a href="CONTRIBUTING.md">Contribuir</a>
</p>

**NautaCode** es un agente de programación con IA que funciona en tu terminal. Es gratuito y de código abierto. Lo diseñamos para quienes programan en Cuba y en otros lugares donde la conexión se corta, los datos cuestan y un apagón puede interrumpir una sesión.

## Qué puedes hacer hoy

Desde la terminal puedes pedirle al agente que explore un repositorio, proponga cambios y ejecute pruebas con los permisos que le concedas. El proyecto está en desarrollo inicial. Todavía no hay una versión publicada.

| En tu equipo | Con conexión |
| --- | --- |
| El agente lee y edita archivos, ejecuta comandos y guarda el historial de la sesión. | El modelo remoto recibe tu solicitud y el contexto necesario para decidir el siguiente paso. |

**Si se corta la conexión**, puedes seguir trabajando en tus archivos. El agente necesita volver a conectarse para obtener nuevas respuestas. Antes de reintentar, revisa los cambios con `git diff` y comprueba si el último comando terminó. Repetir una solicitud puede generar otro cargo.

## Probar desde el código fuente

Usa Git y [Bun 1.4.4](package.json). La primera instalación necesita conexión para descargar las dependencias.

> [!IMPORTANT]
> Usa una cuenta de prueba del sistema sin datos de OpenCode. Esta versión todavía puede compartir rutas de configuración y almacenamiento con OpenCode.

Desde la raíz de tu copia del repositorio, ejecuta lo siguiente para abrir NautaCode en este proyecto.

```sh
bun install --frozen-lockfile
bun run dev "$PWD"
```

Elige un proveedor remoto compatible al que tengas acceso. Para empezar, prueba con una tarea de solo lectura.

> Busca dónde se define el comando de desarrollo y explícame cómo abre la interfaz de terminal. No modifiques archivos.

## Privacidad y costos

El proveedor puede recibir fragmentos de código y salidas de comandos. Evita incluir credenciales o información sensible. Revisa sus tarifas y condiciones de acceso antes de enviar una solicitud.

NautaCode no requiere suscripción. La integración prevista con **NautaCloud AI** será opcional y formará parte de los planes Plus y Pro de NautaCloud. Podrás seguir usando otros proveedores compatibles.

## Funciones previstas

Estas funciones están pendientes. Puedes seguir su avance en la [hoja de ruta](ROADMAP.md).

- **Conexión inestable** — guardar instrucciones sin conexión y controlar cuándo reintentar una solicitud.
- **Apagones** — verificar qué operaciones terminaron antes de retomar una sesión.
- **Datos y presupuesto** — reducir el contexto enviado al modelo y fijar límites de gasto por tarea.

## Participar

Aceptamos contribuciones en español e inglés. Consulta la [guía de contribución](CONTRIBUTING.md) para ejecutar las pruebas de cada paquete. Si informas de una interrupción, indica qué estabas haciendo, qué se completó y qué encontraste al volver. Para problemas de seguridad, sigue la [política de seguridad](SECURITY.md).

NautaCode es un proyecto independiente derivado de [OpenCode](https://github.com/anomalyco/opencode). Conserva los avisos de autoría originales y la [licencia MIT](LICENSE).
