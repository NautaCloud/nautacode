import { RGBA, TextAttributes } from "@opentui/core"
import { For, type JSX } from "solid-js"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { useTheme } from "../context/theme"
import { tint } from "../theme/color"
import { go, logo } from "../logo"

// Brand red from docs/BRAND.md: the drop in the logo, used here for the cursor.
const BRAND_RED = RGBA.fromHex("#FF442B")

export function Logo() {
  const theme = useTheme()
  const dimensions = useTerminalDimensions()

  // The wordmark follows the README logo: "nauta" in the base text color, "code" in the brand blue,
  // and a red cursor standing in for the drop. Other lines keep a single color.
  const brandLine = (line: string) => {
    const start = line.indexOf("nautacode")
    if (start < 0) return undefined
    return (index: number) => {
      if (index >= start + 5 && index < start + 9) return { fg: theme.text.action.primary.selected }
      if (index === start + 9) return { fg: BRAND_RED, bg: BRAND_RED }
      return undefined
    }
  }

  const renderLine = (line: string, base: RGBA, bold: boolean): JSX.Element[] => {
    const attrs = bold ? TextAttributes.BOLD : undefined
    const colors = bold ? brandLine(line) : undefined
    return Array.from(line).map((char, index) => {
      const override = colors?.(index)
      const fg = override?.fg ?? base
      const shadow = override?.bg ?? tint(theme.background.base, fg, 0.25)
      if (char === "_") {
        return (
          <text fg={fg} bg={shadow} attributes={attrs} selectable={false}>
            {" "}
          </text>
        )
      }
      if (char === "^") {
        return (
          <text fg={fg} bg={shadow} attributes={attrs} selectable={false}>
            ▀
          </text>
        )
      }
      if (char === "~") {
        return (
          <text fg={shadow} attributes={attrs} selectable={false}>
            ▀
          </text>
        )
      }
      if (char === ",") {
        return (
          <text fg={shadow} attributes={attrs} selectable={false}>
            ▄
          </text>
        )
      }
      return (
        <text fg={fg} attributes={attrs} selectable={false}>
          {char}
        </text>
      )
    })
  }

  return (
    <box>
      {dimensions().height < 12 ? null : dimensions().width < 22 ? (
        <For each={go.right.slice(1)}>
          {(line) => <box flexDirection="row">{renderLine(line, theme.text.base, true)}</box>}
        </For>
      ) : dimensions().width < 44 ? (
        <>
          <For each={logo.left.slice(1)}>
            {(line) => <box flexDirection="row">{renderLine(line, theme.text.muted, false)}</box>}
          </For>
          <For each={logo.right}>
            {(line) => <box flexDirection="row">{renderLine(line, theme.text.base, true)}</box>}
          </For>
        </>
      ) : (
        <For each={logo.left}>
          {(line, index) => (
            <box flexDirection="row" gap={1}>
              <box flexDirection="row">{renderLine(line, theme.text.muted, false)}</box>
              <box flexDirection="row">{renderLine(logo.right[index()], theme.text.base, true)}</box>
            </box>
          )}
        </For>
      )}
    </box>
  )
}
