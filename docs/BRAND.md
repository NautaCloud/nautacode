# NautaCode brand

Use the lowercase **nautacode** logo and the tagline **Built to keep going.** The [light-background logo](../assets/branding/logo-dark.png) and [dark-background logo](../assets/branding/logo-white.png) are the visual references. Keep the red drop inside the second “a”.

| Color | Use |
| --- | --- |
| Blue `#0014B0` | “code”, badge labels and outlines, links on white |
| White `#FFFFFF` | “nauta” on dark backgrounds, badge values and text on blue |
| Red `#FF442B` | Small details such as the drop or a badge dot |

Use the logo’s dark lettering on light surfaces. In the terminal, keep the monospace stack and the `nautacode_` cursor fallback. Use lighter blue on dark surfaces for contrast. Keep syntax, diffs and status colors distinct from branding. Include text for status and respect `NO_COLOR`.

## Terminal

- The home screen draws the wordmark with half blocks (`packages/tui/src/wordmark.ts`) from 28 rows and 66 columns, with the tagline centered below. It is upright, unlike the image logo: an italic at this size breaks the letters. Smaller terminals use the compact `nautacode_` logo (`packages/tui/src/logo.ts`).
- The default theme is `nautacode`, in the full interface and in `mini`. Its surfaces are shades of navy, and text, secondary text and syntax keep at least 4.5:1 contrast on them (`packages/tui/test/theme/nautacode-contrast.test.ts`). Brand blue marks keys and list bullets; headings are orange. The inherited themes stay selectable.
- Terminal titles use `NautaCode` and `NC | <session>`.

## Names in text

- The product is **NautaCode**, the command and wordmark `nautacode`. The agent introduces itself to the model as NautaCode.
- Bug reports, from the crash screen and from the `report` skill, go to `NautaCloud/nautacode`.
- **OpenCode** stays where it names something real: the upstream project and its license notices, the OpenCode provider and its Console, Go and Zen services, and the upstream documentation.
- Identifiers kept for compatibility are not branding: `@opencode/*` packages, `OPENCODE_*` variables, `opencode.json` files, protocol and plugin ids.

`packages/core/test/brand.test.ts` checks the system prompts and where bug reports go.

## Terminal decorations

With the `nautacode` theme the TUI borrows the website's shapes (`packages/tui/src/component/brand.tsx`): a stepped cut at the bottom right corner of message, prompt and dialog panels, a red rule under the tabs and over dialogs, and small red squares by the tagline and each reply's footer. Orange appears only in small details: headings, the activity marker and the wordmark's offset shadow. Panels cast no shadow. "code" uses the logo's `#0014B0`, which is faint on the dark surface by choice. Other themes show none of this.
