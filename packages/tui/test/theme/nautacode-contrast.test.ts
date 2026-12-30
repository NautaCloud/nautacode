import { describe, expect, test } from "bun:test"
import type { RGBA } from "@opentui/core"
import { resolveThemeDocument } from "@opencode/theme/tui"
import { getNautaCodeTheme } from "../../src/theme"
import theme from "../../src/theme/assets/v2/nautacode.json"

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
        string: theme.syntax.string,
        variable: theme.syntax.variable,
        error: theme.text.feedback.error.base,
        warning: theme.text.feedback.warning.base,
        success: theme.text.feedback.success.base,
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

  test("uses only colors of the NautaCloud website", () => {
    const palette = [
      ...["#101B9B", "#0D178A", "#0A1278", "#1025A7", "#F0A300", "#E8001D", "#B00020", "#16803A"],
      ...["#FFFFFF", "#1A1A1A", "#666666", "#E0E0E0", "#EEF0FF", "#F5F6FF", "#F7F8FF"],
    ]
    const used = JSON.stringify(theme).match(/#[0-9a-fA-F]{6}/g) ?? []
    expect(used.filter((color) => !palette.includes(color.toUpperCase()))).toEqual([])
  })
})
