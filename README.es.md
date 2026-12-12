# nautacode_

![Marca de NautaCode](assets/branding/mark-dark.svg)

**Built to keep going.**

NautaCode es un agente de programación con IA, gratuito y pensado para desarrolladores en Cuba y en cualquier lugar donde internet sea inestable o costoso. Está en desarrollo inicial y todavía no tiene una versión publicada.

[English](README.md) · [Contribuir](CONTRIBUTING.md) · [Licencia](LICENSE)

## Estado del código

El código actual es un fork de [OpenCode](https://github.com/anomalyco/opencode). Todavía usa nombres de comandos, rutas de datos y ajustes de actualización heredados. Usa un directorio personal de prueba separado para no acceder a un perfil existente. El ejecutable `nautacode` y su perfil independiente están en preparación.

El agente y sus herramientas se ejecutan localmente. La inferencia requiere un proveedor remoto compatible y conexión. La recuperación de conexión, la cola de instrucciones sin conexión, los controles de presupuesto y la integración con NautaCloud AI están planificados; aún no funcionan. Las aplicaciones de escritorio y web no están validadas para NautaCode.

## Ejecutar desde el código fuente

Usa Bun `1.4.4`, indicado en [package.json](package.json). Desde la raíz:

```sh
bun install --frozen-lockfile
bun run dev
```

Estos comandos usan el punto de entrada de desarrollo heredado. [CONTRIBUTING.md](CONTRIBUTING.md) explica las verificaciones por paquete. El [brief de bootstrap](docs/maintainer/bootstrap.md) contiene el trabajo propuesto; sus issues están publicados en el [roadmap](ROADMAP.md).

## Atribución

NautaCode es un fork independiente de OpenCode. Conservamos los avisos de copyright y la [licencia MIT](LICENSE). Sus mantenedores originales no avalan este proyecto.
