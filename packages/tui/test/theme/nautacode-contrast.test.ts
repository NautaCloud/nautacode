import { describe, expect, test } from "bun:test"
import type { RGBA } from "@opentui/core"
import { resolveThemeDocument } from "@opencode/theme/tui"
import { getNautaCodeTheme } from "../../src/theme"

const luminance = (color: RGBA) => {
  const channel = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}
const contrast = (a: RGBA, b: RGBA) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high! + 0.05) / (low! + 0.05)
}

// WCAG AA: 4.5 for text, on every surface the default theme draws it on.
describe("nautacode theme legibility", () => {
  for (const mode of ["dark", "light"] as const) {
    test(`${mode}: text, secondary text and syntax are readable`, () => {
      const theme = resolveThemeDocument(getNautaCodeTheme(), mode)
      const surfaces = {
        base: theme.background.base,
        raised: theme.background.raised.base,
        high: theme.background.raised.high,
      }
      const texts = {
        base: theme.text.base,
        muted: theme.text.muted,
        brand: theme.text.action.primary.selected,
        comment: theme.syntax.comment,
        keyword: theme.syntax.keyword,
        heading: theme.markdown.heading,
      }
      const failures = Object.entries(surfaces).flatMap(([surface, background]) =>
        Object.entries(texts).flatMap(([name, color]) => {
          const ratio = contrast(color, background)
          return ratio >= 4.5 ? [] : [`${name} on ${surface}: ${ratio.toFixed(2)}`]
        }),
      )
      expect(failures).toEqual([])
    })
  }
})
