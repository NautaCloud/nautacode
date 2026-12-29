import { describe, expect, test } from "bun:test"
import path from "path"

// The agent presents itself as NautaCode, and bug reports never go to the upstream project (docs/BRAND.md).
const root = path.join(import.meta.dir, "../..")
const read = (file: string) => Bun.file(path.join(root, file)).text()

describe("NautaCode identity", () => {
  test("system prompts name NautaCode, not OpenCode", async () => {
    const files = [
      "core/src/session/runner/prompt/system.txt",
      ...["gpt", "gpt-6.2", "gpt-astra", "trinity"].map((name) => `core/src/plugin/system-prompt/${name}.txt`),
    ]
    for (const file of files) {
      const first = (await read(file)).split("\n")[0]
      expect(first).toContain("NautaCode")
      expect(first).not.toMatch(/opencode/i)
    }
  })

  test("bug reports are filed in the NautaCode repository", async () => {
    for (const file of ["core/src/plugin/skill/report.md", "tui/src/component/error-component.tsx"]) {
      const content = await read(file)
      expect(content).toContain("NautaCloud/nautacode")
      expect(content).not.toContain("anomalyco")
    }
  })

  test("the crash report fills the fields of the NautaCode issue form", async () => {
    const form = await read("../.github/ISSUE_TEMPLATE/bug-report.yml")
    const screen = await read("tui/src/component/error-component.tsx")
    const fields = [...screen.matchAll(/url\.searchParams\.set\("([a-z-]+)"/g)].map((match) => match[1])
    for (const field of fields.filter((name) => name !== "title")) expect(form).toContain(`id: ${field}`)
  })
})
