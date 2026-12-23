# Interface language / Idioma de la interfaz

Status (2026-12-22): **the terminal UI and the command help are available in Spanish.** Choose it with `NAUTACODE_LANG=es` (or a Spanish `LANG`). The command palette, dialogs, settings, toasts, permission questions, session screens, error screens and the `--help` text of every command are translated, as are the connectivity, data, secret-hiding and first-run messages and `nautacode doctor`. What is **not** translated is listed under "Not translated" below. Anything not listed in the catalogs is shown in English, never blank.

Estado: **la interfaz de terminal y la ayuda de los comandos están disponibles en español.** Actívala con `NAUTACODE_LANG=es` (o un `LANG` en español). Lo que no está traducido aparece en "Not translated".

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

## Not translated / Lo que no esta traducido

- Text that comes from outside the interface: model answers, tool output, file names, session titles, provider and server error messages (the Spanish hint line under an error says what to do), and the names of providers and models.
- The `mini` interface (`nautacode mini`) and the developer screens (storybook, debug bar).
- The usage-limit and plan screens of OpenCode Console, which only appear if you sign in to that provider.
- Descriptions of key bindings in the configuration schema, internal error messages meant for developers, and flag, command and option names (they stay as typed).
- Messages from the command parser (for example "unknown flag"); only the help text is translated.
- Text built from several parts that the catalogs do not list. A phrase that is not found is shown in English.

How it is done: interface text is written in English in the code and `packages/tui/src/util/phrases.ts` maps each English phrase to its Spanish text (`tr()` for fixed text, `trp()` for toasts with a value). Only an exact phrase is translated, so a session title or a file name is never rewritten. The command help works the same way in `packages/cli/src/util/help-language.ts`.

## Adding or fixing a translation / Agregar o corregir una traduccion

The connectivity and recovery messages are in the catalog `packages/tui/src/util/i18n.ts` and the rest of the interface in `packages/tui/src/util/phrases.ts` (see above): English is the source and the fallback. A test checks that the catalog has the same keys and placeholders in both languages (`packages/tui/test/util/i18n.test.ts`), and another that every phrase of the table still exists in the source (`packages/tui/test/util/phrases.test.ts`, `packages/cli/test/help-language.test.ts`), so renaming an English text without its Spanish one fails. The Spanish text was reviewed by a native speaker (reported by the maintainer, #91); corrections are welcome as issues or PRs.
