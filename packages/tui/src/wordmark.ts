// Large nautacode wordmark drawn with half blocks, one terminal row per two pixel rows.
// Follows the README logo: "nauta" in the base color, "code" in blue, a red drop inside the second "a",
// and a slight italic slant. Colors are palette keys so the component can resolve them from the theme.
export type WordmarkColor = "base" | "blue" | "red"
export type WordmarkCell = { readonly char: string; readonly fg?: WordmarkColor; readonly bg?: WordmarkColor }

const HEIGHT = 12
const SLANT = 0

// Glyphs are 6 pixels wide. Rows 1-4 are the ascender area, rows 5-12 the x-height. "r" is the red drop.
const blank = ["......", "......", "......", "......"]
const glyphs: Record<string, readonly string[]> = {
  n: [...blank, "XXXXX.", "XXXXXX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX"],
  a: [...blank, ".XXXX.", "XXXXXX", "....XX", ".XXXXX", "XX..XX", "XX..XX", "XXXXXX", ".XXXXX"],
  A: [...blank, ".XXXX.", "XXXXXX", "....XX", ".XXXXX", "XXrrXX", "XXrrXX", "XXXXXX", ".XXXXX"],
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

const GAP = 1

function pixels(): (WordmarkColor | undefined)[][] {
  const width = letters.length * 6 + (letters.length - 1) * GAP + SLANT
  const grid: (WordmarkColor | undefined)[][] = Array.from({ length: HEIGHT }, () => Array(width).fill(undefined))
  letters.forEach(([key, color], index) => {
    const x0 = index * (6 + GAP)
    glyphs[key].forEach((row, y) => {
      const shift = Math.floor(((HEIGHT - 1 - y) * SLANT) / HEIGHT)
      Array.from(row).forEach((px, x) => {
        if (px === "X") grid[y][x0 + x + shift] = color
        if (px === "r") grid[y][x0 + x + shift] = "red"
      })
    })
  })
  return grid
}

export function wordmark(): WordmarkCell[][] {
  const grid = pixels()
  const rows: WordmarkCell[][] = []
  for (let y = 0; y < HEIGHT; y += 2) {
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

export const wordmarkWidth = letters.length * 6 + (letters.length - 1) * GAP + SLANT
