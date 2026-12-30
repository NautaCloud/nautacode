import { RGBA, TextAttributes } from "@opentui/core"
import { BRAND_ORANGE, BRAND_RED } from "./brand"
import { For, type JSX } from "solid-js"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { useBrand, useTheme } from "../context/theme"
import { tint } from "../theme/color"
import { go, logo } from "../logo"
import { wordmark, wordmarkWidth, type WordmarkColor } from "../wordmark"

export function Logo() {
  const theme = useTheme()
  const brand = useBrand()
  const dimensions = useTerminalDimensions()

  // The wordmark follows the README logo: "nauta" in the base text color, "code" in the brand blue (one color with "nauta" in the NautaCode theme),
  // and a red cursor standing in for the drop. Other lines keep a single color.
  const brandLine = (line: string) => {
    const start = line.indexOf("nautacode")
    if (start < 0) return undefined
    return (index: number) => {
      if (index >= start + 5 && index < start + 9)
        return { fg: brand() ? theme.text.base : theme.text.action.primary.selected }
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

  const big = wordmark()
  const paint = (color: WordmarkColor | undefined) =>
    color === "blue"
      ? brand()
        ? theme.text.base
        : theme.text.action.primary.selected
      : color === "red"
        ? BRAND_RED
        : color === "shadow"
          ? brand()
            ? BRAND_ORANGE
            : undefined
          : color
            ? theme.text.base
            : undefined

  return (
    <box>
      {dimensions().height >= 28 && dimensions().width >= wordmarkWidth + 4 ? (
        <>
          <For each={big}>
            {(row) => (
              <box flexDirection="row">
                <For each={row}>
                  {(cell) => (
                    <text fg={paint(cell.fg)} bg={paint(cell.bg)} selectable={false}>
                      {!brand() && cell.fg === "shadow" ? " " : cell.char}
                    </text>
                  )}
                </For>
              </box>
            )}
          </For>
          <box width={wordmarkWidth} flexDirection="row" justifyContent="center" gap={1} paddingTop={1}>
            <text fg={BRAND_RED} selectable={false}>
              ▪
            </text>
            <text fg={theme.text.muted} selectable={false}>
              Built to keep going.
            </text>
            <text fg={BRAND_RED} selectable={false}>
              ▪
            </text>
          </box>
        </>
      ) : dimensions().height < 12 ? null : dimensions().width < 22 ? (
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
