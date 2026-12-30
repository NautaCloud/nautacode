// The website's shapes in terminal cells (docs/BRAND.md): a cut bottom-right corner, an orange offset shadow and a
// red rule. They decorate the `nautacode` theme only: callers check `useBrand()`, which lives with the theme.
import { RGBA } from "@opentui/core"
import { EmptyBorder } from "../ui/border"

export const BRAND_ORANGE = RGBA.fromHex("#F0A300")
export const BRAND_RED = RGBA.fromHex("#E8001D")

/**
 * The last row of a filled panel: a thin orange shadow along its foot, offset from the left, and a stepped cut at the
 * bottom right corner.
 */
export function BrandEdge(props: { fill: RGBA }) {
  return (
    <box height={1} flexDirection="row" flexShrink={0}>
      <box width={2} flexShrink={0} height={1} backgroundColor={props.fill} />
      <box
        flexGrow={1}
        height={1}
        backgroundColor={props.fill}
        border={["bottom"]}
        borderColor={BRAND_ORANGE}
        customBorderChars={{ ...EmptyBorder, horizontal: "▂" }}
      />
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
