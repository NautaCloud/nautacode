import { describe, expect, test } from "bun:test"
import { KEYS, lines, visible } from "../../src/util/first-run"

describe("first-run guide", () => {
  test("has the same five lines in both languages and no unfilled placeholder", () => {
    expect(lines("en")).toHaveLength(KEYS.length)
    expect(lines("es")).toHaveLength(KEYS.length)
    for (const line of [...lines("en"), ...lines("es")]) expect(line).not.toMatch(/\{\w+\}/)
  })

  test("names the real commands in both languages and says where data goes", () => {
    for (const lang of ["en", "es"] as const) {
      const text = lines(lang).join("\n")
      expect(text).toContain("/connect")
      expect(text).toContain("/models")
    }
    expect(lines("en").join(" ")).toContain("stay on this computer")
    expect(lines("es").join(" ")).toContain("se quedan en esta computadora")
  })

  test("appears only after the catalog loaded and while no model is selected", () => {
    expect(visible({ catalogReady: false, selected: false })).toBe(false)
    expect(visible({ catalogReady: true, selected: false })).toBe(true)
    expect(visible({ catalogReady: true, selected: true })).toBe(false)
    expect(visible({ catalogReady: false, selected: true })).toBe(false)
  })
})
