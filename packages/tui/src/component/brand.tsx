// The website's shapes in terminal cells (docs/BRAND.md): a cut bottom-right corner, a red rule and orange
// details. They decorate the `nautacode` theme only: callers check `useBrand()`, which lives with the theme.
import { RGBA } from "@opentui/core"
import { EmptyBorder } from "../ui/border"

// The blue of "code" and the red of the drop, as in the logo files (assets/branding).
export const BRAND_BLUE = RGBA.fromHex("#0014B0")
export const DROP_RED = RGBA.fromHex("#FF442B")
export const BRAND_ORANGE = RGBA.fromHex("#F0A300")
export const BRAND_RED = RGBA.fromHex("#E8001D")

/** The last row of a filled panel, cut in a step at its bottom right corner. */
export function BrandEdge(props: { fill: RGBA }) {
  return (
    <box height={1} flexDirection="row" flexShrink={0}>
      <box flexGrow={1} height={1} backgroundColor={props.fill} />
      <text flexShrink={0} width={2} fg={props.fill} selectable={false}>
        ▀
      </text>
    </box>
  )
}

/** A thin red rule, as under the website's header. */
export function BrandRule() {
  return (
    <box
      height={1}
      flexShrink={0}
      border={["top"]}
      borderColor={BRAND_RED}
      customBorderChars={{ ...EmptyBorder, horizontal: "▔" }}
    />
  )
}
