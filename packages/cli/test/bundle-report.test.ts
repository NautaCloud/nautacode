import { describe, expect, test } from "bun:test"
import { format, owner, summarize } from "../script/bundle-report"

describe("bundle report", () => {
  test("names the package that owns a file", () => {
    expect(owner("node_modules/effect/dist/Effect.js")).toBe("effect")
    expect(owner("../../node_modules/@scope/pkg/lib/a.js")).toBe("@scope/pkg")
    expect(owner("node_modules/a/node_modules/b/index.js")).toBe("b")
    expect(owner("..\\..\\node_modules\\zod\\v4\\index.js")).toBe("zod")
    expect(owner("../core/src/session.ts")).toBe("core")
    expect(owner("../../packages/core/src/session.ts")).toBe("packages/core")
  })

  test("adds the bytes of every input of every output, biggest first", () => {
    const rows = summarize({
      outputs: {
        "a.js": { inputs: { "node_modules/effect/a.js": { bytesInOutput: 300 }, "../../packages/core/src/x.ts": { bytesInOutput: 100 } } },
        "b.js": { inputs: { "node_modules/effect/b.js": { bytesInOutput: 200 }, "node_modules/zod/z.js": { bytesInOutput: 50 } } },
      },
    })
    expect(rows).toEqual([
      { name: "effect", bytes: 500 },
      { name: "packages/core", bytes: 100 },
      { name: "zod", bytes: 50 },
    ])
    expect(format(rows)).toContain("effect")
  })
})
