import { describe, expect, test } from "bun:test"
import { wordmark, wordmarkWidth } from "../src/wordmark"

describe("wordmark", () => {
  const rows = wordmark()

  test("draws seven equally wide rows that fit 80 columns", () => {
    expect(rows).toHaveLength(7)
    expect(wordmarkWidth + 4).toBeLessThanOrEqual(80)
    for (const row of rows) expect(row).toHaveLength(wordmarkWidth)
  })

  test("colors nauta as base and code as blue", () => {
    const colors = new Set(rows.flat().flatMap((cell) => [cell.fg, cell.bg]))
    expect(colors.has("base")).toBe(true)
    expect(colors.has("blue")).toBe(true)
  })

  test("places a single red drop inside the second a", () => {
    const red = rows.flatMap((row, y) =>
      row.flatMap((cell, x) => (cell.fg === "red" || cell.bg === "red" ? [{ x, y }] : [])),
    )
    expect(red.length).toBeGreaterThan(0)
    // The second "a" is the fifth letter: six pixels per letter plus a one pixel gap.
    const start = 4 * 8
    for (const cell of red) {
      expect(cell.x).toBeGreaterThanOrEqual(start)
      expect(cell.x).toBeLessThan(start + 6)
    }
  })

  test("uses only block characters and spaces", () => {
    for (const cell of rows.flat()) expect(" ▀▄█").toContain(cell.char)
  })
})
