import { describe, expect, test } from "bun:test"
import { check, format, globToRegExp, parseAllowlist } from "../src/large-files"

const MB = 1024 * 1024

describe("large file guard", () => {
  test("passes ordinary source changes", () => {
    expect(check([{ path: "packages/core/src/a.ts", bytes: 4_000 }])).toEqual([])
  })

  test("flags files over the size limit", () => {
    expect(check([{ path: "packages/core/src/big.json", bytes: 2 * MB }])).toEqual([
      { path: "packages/core/src/big.json", reason: "size", bytes: 2 * MB },
    ])
  })

  test("allows a file exactly at the limit", () => {
    expect(check([{ path: "a.json", bytes: MB }])).toEqual([])
  })

  test("flags binary and media extensions even when small", () => {
    const result = check([
      { path: "tools/helper.EXE", bytes: 10 },
      { path: "docs/demo.mp4", bytes: 100 },
    ])
    expect(result.map((item) => [item.path, item.reason])).toEqual([
      ["tools/helper.EXE", "extension"],
      ["docs/demo.mp4", "extension"],
    ])
  })

  test("honors a custom limit", () => {
    expect(check([{ path: "a.txt", bytes: 600 }], { maxBytes: 500 })).toHaveLength(1)
  })

  test("allowlist globs skip matching paths", () => {
    const allow = parseAllowlist("# logos\nassets/branding/**\npackages/core/src/models-dev/snapshot.txt\n")
    expect(
      check(
        [
          { path: "assets/branding/logo.png", bytes: 3 * MB },
          { path: "assets/branding/deep/icon.mp4", bytes: 3 * MB },
          { path: "packages/core/src/models-dev/snapshot.txt", bytes: 12 * MB },
          { path: "assets/other/logo.png", bytes: 3 * MB },
        ],
        { allow },
      ).map((item) => item.path),
    ).toEqual(["assets/other/logo.png"])
  })

  test("glob matching distinguishes * from **", () => {
    expect(globToRegExp("a/*.json").test("a/x.json")).toBe(true)
    expect(globToRegExp("a/*.json").test("a/b/x.json")).toBe(false)
    expect(globToRegExp("a/**/x.json").test("a/b/c/x.json")).toBe(true)
    expect(globToRegExp("a/**/x.json").test("a/x.json")).toBe(true)
    expect(globToRegExp("a?.txt").test("ab.txt")).toBe(true)
    expect(globToRegExp("a.b").test("axb")).toBe(false)
  })

  test("the message is bilingual and names the allowlist", () => {
    const message = format([{ path: "x.mp4", reason: "extension", bytes: 5 * MB }])
    expect(message).toContain("x.mp4")
    expect(message).toContain("large-files-allowlist.txt")
    expect(message).toContain("historial")
    expect(format([])).toBe("")
  })
})
