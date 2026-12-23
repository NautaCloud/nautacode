import { describe, expect, test } from "bun:test"
import { Glob } from "bun"
import path from "node:path"
import { descriptions, localizeHelp } from "../src/util/help-language"

// NC-029. Only the help text is translated; this checks the table, not the whole command tree.

// Texts that come from the command framework and not from this repository's sources.
const framework = [
  "Show help information",
  "Show version information",
  "Start wizard mode for a command",
  "Print shell completion script",
  "Sets the minimum log level",
]

describe("help in Spanish", () => {
  const sample = ["DESCRIPTION", "  Run NautaCode with a message", "USAGE", "  nautacode run <subcommand> [flags]", "FLAGS", "  --help, -h    Show help information (choices: a, b)"].join("\n")

  test("English output is returned unchanged", () => {
    expect(localizeHelp(sample, "en")).toBe(sample)
  })

  test("headings and known descriptions are translated, and flags are left alone", () => {
    const text = localizeHelp(sample, "es")
    expect(text).toContain("DESCRIPCIÓN")
    expect(text).toContain("Ejecutar NautaCode con un mensaje")
    expect(text).toContain("USO")
    expect(text).toContain("<subcomando> [opciones]")
    expect(text).toContain("--help, -h")
    expect(text).toContain("(valores: a, b)")
  })

  test("a heading with color codes keeps its color", () => {
    expect(localizeHelp("\u001b[1mSUBCOMMANDS\u001b[0m", "es")).toBe("\u001b[1mSUBCOMANDOS\u001b[0m")
  })

  test("text that is not listed is not changed", () => {
    expect(localizeHelp("  something else entirely", "es")).toBe("  something else entirely")
  })

  test("every description is still in the command definitions, so a renamed help text cannot leave a dead entry", async () => {
    const root = path.resolve(import.meta.dir, "../src")
    let source = ""
    for await (const file of new Glob("**/*.ts").scan({ cwd: root })) {
      if (file.endsWith("help-language.ts")) continue
      source += await Bun.file(path.join(root, file)).text()
    }
    const missing = Object.keys(descriptions).filter((key) => !framework.includes(key) && !source.includes(key))
    expect(missing).toEqual([])
  })
})
