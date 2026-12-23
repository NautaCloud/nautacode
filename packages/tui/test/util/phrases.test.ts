import { describe, expect, test } from "bun:test"
import { Glob } from "bun"
import path from "node:path"
import { es, patterns, tr, trp } from "../../src/util/phrases"

describe("phrases", () => {
  test("English text is returned unchanged", () => {
    expect(tr("New session", "en")).toBe("New session")
    expect(trp("Failed to update plugin x", "en")).toBe("Failed to update plugin x")
  })

  test("a listed phrase is translated and anything else is left alone", () => {
    expect(tr("New session", "es")).toBe("Nueva sesión")
    expect(tr("My own session title", "es")).toBe("My own session title")
    // A phrase with a value is not matched by tr(), so user text such as a session title is never rewritten.
    expect(tr("Failed to update plugin x", "es")).toBe("Failed to update plugin x")
    expect(tr("Agent not found: x", "es")).toBe("Agent not found: x")
  })

  test("a message with a value is translated by trp()", () => {
    expect(trp("Failed to update plugin foo", "es")).toBe("No se pudo actualizar el plugin foo")
    expect(trp('Connect "github" to use its tools.', "es")).toBe('Conecta "github" para usar sus herramientas.')
    expect(trp("3 sessions need input", "es")).toBe("3 sesiones necesitan tu respuesta")
    expect(trp("Something else entirely", "es")).toBe("Something else entirely")
  })

  test("every Spanish text keeps what the English one shows, and none is empty", () => {
    for (const [english, spanish] of Object.entries(es)) {
      expect(spanish.trim().length).toBeGreaterThan(0)
      // Command names, flags and keys written in the English text stay as they are.
      for (const token of english.match(/\/[a-z]+|ctrl\+[a-z]|\$[A-Z]+|`[^`]+`/g) ?? []) expect({ english, ok: spanish.includes(token) }).toEqual({ english, ok: true })
    }
  })

  test("every pattern's replacement only uses groups the pattern captures", () => {
    for (const [pattern, spanish] of patterns) {
      const groups = new RegExp(pattern.source + "|").exec("")!.length - 1
      for (const used of spanish.match(/\$\d/g) ?? []) expect(Number(used.slice(1))).toBeLessThanOrEqual(groups)
    }
  })

  test("every phrase still appears in the source, so renaming an English text cannot leave a dead entry", async () => {
    const root = path.resolve(import.meta.dir, "../../src")
    let source = ""
    for await (const file of new Glob("**/*.{ts,tsx}").scan({ cwd: root })) {
      if (file === "util/phrases.ts") continue
      source += await Bun.file(path.join(root, file)).text()
    }
    const missing = Object.keys(es).filter((key) => !source.includes(key))
    expect(missing).toEqual([])
  })
})
