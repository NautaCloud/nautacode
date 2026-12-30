<!--
BORRADOR — NO ES EL README VIGENTE.

Así podría verse README.es.md cuando NC-019 publique un paquete real.
NO lo copies sobre README.es.md hasta reemplazar cada <<MARCADOR>> con un valor
verificado (titularidad del registro, URL real, checksum real, plataformas probadas).
No inventes URLs de instalación, nombres de paquete, versiones ni hashes.
Las funciones marcadas [PLANIFICADO] deben quitarse o confirmarse antes del lanzamiento.
-->

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-white.png">
    <img src="assets/branding/logo-dark.png" width="560" alt="NautaCode">
  </picture>
</h1>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="CONTRIBUTING.md">Contribuir</a>
</p>

**NautaCode** es un agente de programación con IA, gratuito y de código abierto, para tu terminal. Es un fork independiente de [OpenCode](https://github.com/anomalyco/opencode) pensado para desarrolladores en Cuba y en cualquier lugar donde la conexión sea inestable o los datos sean caros. El agente y sus herramientas se ejecutan en tu máquina. Un modelo remoto decide qué hacer a continuación.

## Instalación

Última versión: **<<VERSIÓN>>** (<<FECHA_DE_LANZAMIENTO>>). Notas de la versión: <<URL_DE_NOTAS>>.

Plataformas compatibles (lista solo las que se compilaron y probaron): <<macOS / Linux / Windows + arquitecturas>>.

### Opción 1: gestor de paquetes

```sh
<<COMANDO_DE_INSTALACIÓN_VERIFICADO>>
```

### Opción 2: descargar una vez e instalar sin conexión

Descarga el archivo de tu plataforma desde <<URL_DE_RELEASES_VERIFICADA>> con la mejor conexión que tengas y verifícalo antes de instalar.

```sh
shasum -a 256 <<NOMBRE_DEL_ARCHIVO>>
# Compáralo con el checksum publicado: <<URL_DEL_CHECKSUM>>
```

Guarda el archivo. Podrás reinstalar o compartirlo por USB o red local sin volver a descargarlo.

### Comprobar la instalación

```sh
nautacode --version
```

NautaCode se instala como `nautacode` y usa sus propias rutas de configuración, caché y almacenamiento. Puede convivir con OpenCode. NautaCode no lee ni migra datos de OpenCode automáticamente.

### Desinstalar

```sh
<<COMANDO_DE_DESINSTALACIÓN_VERIFICADO>>
```

### Actualizaciones

Las actualizaciones nunca son forzadas. Lee las notas de la versión antes de actualizar, porque una descarga grande puede ser costosa. <<Describe el comportamiento real de las actualizaciones y cómo desactivarlas, solo si está implementado.>>

## Tu primera sesión

1. Abre una terminal en tu proyecto y ejecuta `nautacode`.
2. Escribe `/connect` y sigue las instrucciones de tu proveedor.
3. Usa `/models` para elegir un modelo.
4. Describe la tarea y pon límites al agente. Por ejemplo:

   > Encuentra dónde están las pruebas de `parseConfig` y explica por qué falla una de ellas. No modifiques ningún archivo.

5. Revisa las solicitudes de permiso antes de aprobarlas. Si pides ediciones, comprueba los archivos cambiados con `git diff` y los resultados de las pruebas.

Usa `/new` para otra tarea, `/sessions` para reabrir una conversación guardada y `/help` para ver los comandos disponibles.

## Proveedores y costos

NautaCode no requiere suscripción. Tú eliges un proveedor remoto compatible y un modelo al que tengas acceso. Tu proveedor puede cobrar por las solicitudes al modelo, incluidos los reintentos.

NautaCloud AI es un proveedor opcional, se paga aparte de los planes de NautaCloud y requiere que aprueben tu cuenta. <<Incluir solo cuando NC-001 y NC-002 estén publicados y la disponibilidad esté verificada.>> La disponibilidad y los términos de cada proveedor dependen de tu ubicación. Revisa sus condiciones antes de usarlo. NautaCode no ayuda a eludir restricciones de proveedores.

## Conectividad, privacidad y costos

Los archivos y el historial de sesiones se quedan en tu máquina. Tu proveedor recibe tu solicitud y también puede recibir fragmentos de código y la salida de comandos. No incluyas credenciales ni datos sensibles en la conversación.

Para gastar menos datos, nombra los archivos o pruebas relevantes y pide solo las líneas de log que expliquen un fallo.

**Si pierdes la conexión**, puedes seguir editando archivos tú mismo. El agente necesita conexión para generar respuestas nuevas del modelo. Antes de repetir una operación, comprueba qué se guardó con `git status` y `git diff`, sobre todo si pudo afectar a un servicio externo.

Funciones de resiliencia. Quita o confirma cada línea antes del lanzamiento:

- Modo de bajo ancho de banda y métricas de transferencia: [PLANIFICADO] NC-012
- Reintentos y reconexión seguros: [PLANIFICADO] NC-006
- Cola de instrucciones sin conexión: [PLANIFICADO] NC-008
- Diario de ejecución durable y recuperación tras un apagón: [PLANIFICADO] NC-009, NC-010
- Textos de interfaz en español para conectividad y recuperación: [PLANIFICADO] NC-017

NautaCode no puede generar nuevas decisiones del modelo sin conexión y no garantiza recuperar una respuesta remota interrumpida, salvo que el proveedor lo permita.

## Compilar desde el código fuente

Para contribuidores. Necesitas Git y la versión de Bun indicada en el campo `packageManager` de [package.json](package.json).

```sh
bun install --frozen-lockfile
bun run dev "$PWD"
```

## Comunidad y licencia

Aceptamos contribuciones en español e inglés. Consulta la [guía de contribución](CONTRIBUTING.md) y la [política de seguridad](SECURITY.md).

NautaCode se distribuye bajo la [licencia MIT](LICENSE) y conserva los avisos de copyright originales de OpenCode.
