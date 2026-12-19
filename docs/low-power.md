# Low-power mode / Modo de bajo consumo

For old laptops and battery backup (NC-026). Set `NAUTACODE_LOW_POWER=1` before starting `nautacode`:

```bash
NAUTACODE_LOW_POWER=1 nautacode
```

Accepted values: `1`, `true`, `yes`, `on` (any case). Anything else, or unset, is the normal mode.

## What it changes / Que cambia

| Setting | Normal | Low power |
|---|---|---|
| Frame-rate cap of the terminal renderer | 60 fps | **15 fps** |
| Frame-rate cap of the direct (mini) mode | 30 fps, up to 60 | **15 fps**, up to 30 |
| Interface animations | on | **off** |
| Cursor blinking | on | **steady** (a blinking cursor redraws on a timer) |

Low power only changes **defaults**. If your config sets `animations` or `cursor.blinking`, your value wins. Keyboard interactions, colors and contrast are unchanged. Tests: `packages/tui/test/config-low-power.test.ts`.

## What is not known / Lo que no se sabe

**No CPU, memory or battery measurement was made.** The issue asks for before-and-after numbers on a reference low-end machine; I could not obtain them (an attempt to sample the real terminal UI failed because the background server did not start from source with an empty profile). The settings above reduce how often the screen is redrawn, but how much CPU that saves on your machine is unmeasured. To measure it, compare `ps -o cputime` of the `nautacode` process over a minute of idle, with and without the variable.

No se midio CPU, memoria ni bateria. Los ajustes reducen cuantas veces se redibuja la pantalla, pero cuanto CPU ahorra en tu maquina no esta medido.

Not changed: how much memory NautaCode uses (the `--smol` runtime flag is already set in release builds), the speed of file search, and anything that runs on the server side.
