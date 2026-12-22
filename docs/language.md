# Interface language / Idioma de la interfaz

Status (2026-12-19): **only the connectivity and recovery messages, the data and secret-hiding lines, the first-run guide, the prompt examples and the no-model labels of the terminal UI are translated. `nautacode doctor` is bilingual too.** The rest of the interface, the command help and the server's own messages are still English (NC-029). Nothing else in NautaCode is available in Spanish yet.

Estado: **solo se traducen los mensajes de conectividad y recuperacion de la TUI.** El resto de la interfaz, la ayuda de los comandos y los mensajes propios del servidor siguen en ingles (NC-029).

## Choosing the language / Elegir el idioma

NautaCode uses Spanish when the first of these that is set starts with `es`: `NAUTACODE_LANG`, `LC_ALL`, `LC_MESSAGES`, `LANG`. Anything else is English.

```bash
NAUTACODE_LANG=es nautacode      # Spanish, whatever the system says
NAUTACODE_LANG=en nautacode      # English, even on a Spanish system
```

`nautacode doctor` reads the same variables.

## What is translated / Que esta traducido

| Where | English | Spanish |
|---|---|---|
| Retry line | `Retrying in 7s · attempt 2 · <server message>` | `Reintentando en 7 s · intento 2 · <server message>` |
| Connection notice (above the prompt) | `⚠ Trouble reaching acme. Trying again.` | `⚠ Hay problemas para conectar con acme. Reintentando.` |
| | `✖ No connection to acme. Your session is saved on this computer; NautaCode keeps trying.` | `✖ Sin conexión con acme. Tu sesión está guardada en esta computadora; NautaCode sigue intentando.` |
| | `↻ acme answered again. Confirming the connection.` | `↻ acme volvió a responder. Confirmando la conexión.` |
| Cut-off response note and the reminder after a long outage | `The response was cut off. …`, `You were offline for {minutes} minutes. …` | `La respuesta se cortó. …`, `Estuviste sin conexión {minutes} minutos. …` |
| Titles of NautaCode's own questions (repeat an interrupted call, send an expensive request, keep using data) | `Send an expensive request?`, `Keep using data?`, `Run {tool} again?` | `¿Enviar una solicitud costosa?`, `¿Seguir usando datos?`, `¿Ejecutar {tool} otra vez?` (the estimate line under the title is still English, it comes from the server) |
| Prompt examples on the home screen and the no-model labels (`Connect a provider`, `No provider selected`) | as written | `Arregla un TODO del código`, `¿Cuál es el stack tecnológico de este proyecto?`, `Arregla las pruebas que fallan`, `Conecta un proveedor`, `Ningún proveedor seleccionado` |
| First-run guide (home screen, until a model is chosen) | `First time here? Two steps: 1. Type /connect and choose your model provider. 2. Type /models to pick a model, then describe your task.` plus where your data goes and what happens offline | `¿Primera vez? Dos pasos: 1. Escribe /connect y elige tu proveedor de modelos. 2. Escribe /models …` |
| Hints under a failed request (Spanish only) | – | transport, rate limit, rejected credential, no quota, and "retrying may be charged again" |

The server's own message (for example "Can't reach api.example.com") is shown as the server sends it, in English; the Spanish hint line explains what to do. Every state is shown with a glyph **and** words, not color alone.

## Adding or fixing a translation / Agregar o corregir una traduccion

The catalogs are in `packages/tui/src/util/i18n.ts`: English is the source and the fallback. A test checks that Spanish has exactly the same keys and placeholders as English (`packages/tui/test/util/i18n.test.ts`). The Spanish text was reviewed by a native speaker (reported by the maintainer, #91); corrections are welcome as issues or PRs.
