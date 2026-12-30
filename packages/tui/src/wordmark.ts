// Large nautacode wordmark drawn with half blocks, one terminal row per two pixel rows.
// Follows the README logo: "nauta" in the base color, "code" in blue, a red drop inside the second "a",
// drawn upright. Colors are palette keys so the component can resolve them from the theme.
export type WordmarkColor = "base" | "blue" | "red" | "shadow"
export type WordmarkCell = { readonly char: string; readonly fg?: WordmarkColor; readonly bg?: WordmarkColor }

const HEIGHT = 12
// Upright on purpose: at this size an italic steps the strokes sideways and the letters stop reading.

// Glyphs are 6 pixels wide. Rows 1-4 are the ascender area, rows 5-12 the x-height. "r" is the red drop.
const blank = ["......", "......", "......", "......"]
const glyphs: Record<string, readonly string[]> = {
  n: [...blank, "XXXXX.", "XXXXXX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX"],
  a: [...blank, ".XXXX.", "XXXXXX", "....XX", ".XXXXX", "XX..XX", "XX..XX", "XXXXXX", ".XXXXX"],
  A: [...blank, ".XXXX.", "XXXXXX", "....XX", ".XXXXX", "XX.rXX", "XXrrXX", "XXXXXX", ".XXXXX"],
  u: [...blank, "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XXXXXX", ".XXXXX"],
  t: [
    "..XX..",
    "..XX..",
    "..XX..",
    "..XX..",
    "XXXXXX",
    "XXXXXX",
    "..XX..",
    "..XX..",
    "..XX..",
    "..XX..",
    "..XXXX",
    "...XXX",
  ],
  c: [...blank, ".XXXX.", "XXXXXX", "XX..XX", "XX....", "XX....", "XX..XX", "XXXXXX", ".XXXX."],
  o: [...blank, ".XXXX.", "XXXXXX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XXXXXX", ".XXXX."],
  d: [
    "....XX",
    "....XX",
    "....XX",
    "....XX",
    ".XXXXX",
    "XXXXXX",
    "XX..XX",
    "XX..XX",
    "XX..XX",
    "XX..XX",
    "XXXXXX",
    ".XXXXX",
  ],
  e: [...blank, ".XXXX.", "XXXXXX", "XX..XX", "XXXXXX", "XXXXXX", "XX....", "XXXXXX", ".XXXX."],
}

// "A" is the second "a", the one that holds the drop.
const letters = [
  ["n", "base"],
  ["a", "base"],
  ["u", "base"],
  ["t", "base"],
  ["A", "base"],
  ["c", "blue"],
  ["o", "blue"],
  ["d", "blue"],
  ["e", "blue"],
] as const

// Two pixels between letters, so one stays clear of the shadow.
const GAP = 2
// The shadow falls one pixel right and one down: enough to read as depth without competing with the letters.
const DROP = { x: 1, y: 1 }

function pixels(): (WordmarkColor | undefined)[][] {
  // An even number of pixel rows, since each terminal row holds two.
  const grid: (WordmarkColor | undefined)[][] = Array.from({ length: HEIGHT + 2 }, () =>
    Array(wordmarkWidth).fill(undefined),
  )
  letters.forEach(([key, color], index) => {
    const x0 = index * (6 + GAP)
    glyphs[key].forEach((row, y) => {
      Array.from(row).forEach((px, x) => {
        if (px === "X") grid[y][x0 + x] = color
        if (px === "r") grid[y][x0 + x] = "red"
      })
    })
  })
  // Bottom up, so a shadow never casts a shadow of its own.
  for (let y = grid.length - 1; y >= DROP.y; y--) {
    for (let x = wordmarkWidth - 1; x >= DROP.x; x--) {
      const above = grid[y - DROP.y][x - DROP.x]
      if (!grid[y][x] && above && above !== "shadow") grid[y][x] = "shadow"
    }
  }
  return grid
}

export function wordmark(): WordmarkCell[][] {
  const grid = pixels()
  const rows: WordmarkCell[][] = []
  for (let y = 0; y < grid.length; y += 2) {
    rows.push(
      grid[y].map((top, x): WordmarkCell => {
        const bottom = grid[y + 1][x]
        if (!top && !bottom) return { char: " " }
        if (top && !bottom) return { char: "▀", fg: top }
        if (!top && bottom) return { char: "▄", fg: bottom }
        if (top === bottom) return { char: "█", fg: top }
        return { char: "▀", fg: top, bg: bottom }
      }),
    )
  }
  return rows
}

export const wordmarkWidth = letters.length * 6 + (letters.length - 1) * GAP + DROP.x
