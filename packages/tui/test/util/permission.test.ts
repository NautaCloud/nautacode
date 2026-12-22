import { expect, test } from "bun:test"
import { permissionPresentation } from "../../src/util/permission"

test("NautaCode's own questions show what is asked instead of a generic tool name", () => {
  expect(
    permissionPresentation({
      action: "expensive_request",
      resources: ["about 180,000 input tokens ≈ $0.54 on acme/big, an estimate"],
    }),
  ).toMatchObject({
    title: "Send an expensive request?",
    lines: ["- about 180,000 input tokens ≈ $0.54 on acme/big, an estimate"],
  })
  expect(
    permissionPresentation({ action: "data_threshold", resources: ["this session has moved 12 MB of data"] }),
  ).toMatchObject({ title: "Keep using data?", lines: ["- this session has moved 12 MB of data"] })
  const repeat = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["run_shell"],
    metadata: { tool: "run_shell" },
  })
  expect(repeat.title).toBe("Run run_shell again?")
  expect(repeat.lines.join(" ")).toContain("effects are unknown")
})

test("preserves permission roots and self-contained metadata", () => {
  expect(permissionPresentation({ action: "external_directory", resources: ["/*"] }).title).toBe(
    "Access external directory /",
  )
  expect(permissionPresentation({ action: "external_directory", resources: ["C:/*"] }).title).toBe(
    "Access external directory C:/",
  )
  expect(
    permissionPresentation({ action: "webfetch", resources: [], metadata: { url: "https://example.com" } }),
  ).toMatchObject({
    title: "WebFetch https://example.com",
    lines: ["URL: https://example.com"],
  })
  expect(permissionPresentation({ action: "websearch", resources: [], metadata: { query: "releases" } })).toMatchObject(
    {
      title: 'Web Search "releases"',
      lines: ["Query: releases"],
    },
  )
  expect(
    permissionPresentation({
      action: "artifact_publish",
      resources: ["console:opencode.ai:org_1:private"],
      metadata: {
        title: "Report",
        provider: "console",
        destination: "console:opencode.ai:org_1",
        visibility: "private",
      },
    }),
  ).toMatchObject({ title: 'Publish "Report" to console:opencode.ai:org_1 (private)', lines: [] })
})
