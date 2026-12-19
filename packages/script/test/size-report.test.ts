import { describe, expect, test } from "bun:test"
import { format, measureArtifact, parseLsTree, summarize } from "../src/size-report"

const MB = 1024 * 1024

const lsTree = [
  "100644 blob aaaa    1000\tREADME.md",
  `100644 blob bbbb ${2 * MB}\tpackages/core/src/models-dev/snapshot.txt`,
  "100644 blob cccc     500\tpackages/core/src/a.ts",
  "100644 blob dddd     250\tpackages/cli/src/b.ts",
  "160000 commit eeee       -\tvendor/submodule",
  "120000 blob ffff      12\tlink",
  "",
].join("\n")

describe("size report", () => {
  test("parses git ls-tree -l and skips submodules", () => {
    const entries = parseLsTree(lsTree)
    expect(entries.map((entry) => entry.path)).toEqual([
      "README.md",
      "packages/core/src/models-dev/snapshot.txt",
      "packages/core/src/a.ts",
      "packages/cli/src/b.ts",
      "link",
    ])
  })

  test("keeps paths that contain spaces", () => {
    expect(parseLsTree("100644 blob aaaa      7\tdocs/my file.md\n")).toEqual([{ path: "docs/my file.md", bytes: 7 }])
  })

  test("summarizes totals, largest files and directories", () => {
    const summary = summarize(parseLsTree(lsTree), 2)
    expect(summary.files).toBe(5)
    expect(summary.bytes).toBe(1000 + 2 * MB + 500 + 250 + 12)
    expect(summary.largest.map((entry) => entry.path)).toEqual([
      "packages/core/src/models-dev/snapshot.txt",
      "README.md",
    ])
    expect(summary.byTopDirectory[0]).toEqual(["packages/core", 2 * MB + 500])
  })

  test("formats a before and after comparison", () => {
    const base = summarize([{ path: "a.txt", bytes: MB }])
    const head = summarize([
      { path: "a.txt", bytes: MB },
      { path: "b.txt", bytes: MB },
    ])
    const text = format({ head, base, baseRef: "origin/dev" })
    expect(text).toContain("| `origin/dev` | 1 | 1.00 MB |")
    expect(text).toContain("| head | 2 | 2.00 MB |")
    expect(text).toContain("| change | +1 | +1.00 MB |")
  })

  test("shows a negative change and artifacts", () => {
    const base = summarize([{ path: "a.txt", bytes: 2 * MB }])
    const head = summarize([{ path: "a.txt", bytes: MB }])
    const text = format({ head, base, artifacts: [measureArtifact("cli", new Uint8Array(MB))] })
    expect(text).toContain("| change | 0 | -1.00 MB |")
    expect(text).toContain("| `cli` | 1.00 MB |")
  })

  test("measures gzip size", () => {
    const zeros = measureArtifact("zeros", new Uint8Array(MB))
    expect(zeros.bytes).toBe(MB)
    expect(zeros.gzipBytes).toBeLessThan(5000)
  })
})
