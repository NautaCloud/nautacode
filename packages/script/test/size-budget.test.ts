import { describe, expect, test } from "bun:test"
import { check, failed, format, keyOf, missing } from "../src/size-budget"

const budgets = { limits: { "nautacloud-nautacode-cli-darwin-arm64": 63_000_000, "nautacloud-nautacode-cli-linux-x64": 70_000_000, "nautacloud-nautacode": 10_000 } }

describe("keyOf", () => {
  test("drops the version, including release candidates, and the extension", () => {
    expect(keyOf("nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz")).toBe("nautacloud-nautacode-cli-darwin-arm64")
    expect(keyOf("nautacloud-nautacode-cli-linux-x64-baseline-musl-0.1.0-rc.2.tgz")).toBe("nautacloud-nautacode-cli-linux-x64-baseline-musl")
    expect(keyOf("nautacloud-nautacode-0.1.0.tgz")).toBe("nautacloud-nautacode")
  })
})

describe("check", () => {
  test("marks a package ok, over its limit, or without a limit yet", () => {
    const rows = check(budgets, {
      "nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz": 57_353_283,
      "nautacloud-nautacode-cli-linux-x64-0.1.0.tgz": 70_000_001,
      "nautacloud-nautacode-cli-windows-x64-0.1.0.tgz": 90_000_000,
    })
    expect(rows.map((row) => [row.file, row.status])).toEqual([
      ["nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz", "ok"],
      ["nautacloud-nautacode-cli-linux-x64-0.1.0.tgz", "over"],
      ["nautacloud-nautacode-cli-windows-x64-0.1.0.tgz", "unbudgeted"],
    ])
  })

  test("exactly at the limit is fine", () => {
    expect(check(budgets, { "nautacloud-nautacode-0.1.0.tgz": 10_000 })[0]?.status).toBe("ok")
  })
})

describe("failure", () => {
  const sizes = { "nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz": 57_353_283, "nautacloud-nautacode-cli-linux-x64-0.1.0.tgz": 60_000_000, "nautacloud-nautacode-0.1.0.tgz": 4_000 }

  test("passes when everything is within its limit and nothing budgeted is missing", () => {
    expect(failed(check(budgets, sizes), missing(budgets, sizes))).toBe(false)
  })

  test("fails when a package is over its limit", () => {
    const grown = { ...sizes, "nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz": 64_000_000 }
    expect(failed(check(budgets, grown), missing(budgets, grown))).toBe(true)
  })

  test("fails when a budgeted package is no longer produced", () => {
    const { "nautacloud-nautacode-cli-linux-x64-0.1.0.tgz": _gone, ...lost } = sizes
    expect(missing(budgets, lost)).toEqual(["nautacloud-nautacode-cli-linux-x64"])
    expect(failed(check(budgets, lost), missing(budgets, lost))).toBe(true)
  })

  test("an unbudgeted package never fails the check", () => {
    const only = { "nautacloud-nautacode-cli-windows-x64-0.1.0.tgz": 999_000_000 }
    expect(failed(check({ limits: {} }, only), [])).toBe(false)
  })
})

describe("format", () => {
  test("shows each package, marks the ones over and the ones missing, and says how to raise a limit", () => {
    const sizes = { "nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz": 64_000_000 }
    const text = format(check(budgets, sizes), missing(budgets, sizes))
    expect(text).toContain("| `nautacloud-nautacode-cli-darwin-arm64-0.1.0.tgz` | 64.00 MB | 63.00 MB | **OVER** |")
    expect(text).toContain("`nautacloud-nautacode-cli-linux-x64` | **missing**")
    expect(text).toContain("size-budget.json")
  })
})
