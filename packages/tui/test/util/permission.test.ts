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
  expect(
    permissionPresentation({ action: "resume_after_outage", resources: ["the connection to acme was down for 12 minutes"] }),
  ).toMatchObject({
    title: "Send the pending request after the outage?",
    lines: ["- the connection to acme was down for 12 minutes"],
  })
  expect(permissionPresentation({ action: "retry_after_cut", resources: ["the answer was cut off"] })).toMatchObject({
    title: "Retry the cut-off answer?",
    lines: ["- the answer was cut off"],
  })
  const repeat = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["run_shell"],
    metadata: { tool: "run_shell" },
  })
  expect(repeat.title).toBe("Run run_shell again?")
  expect(repeat.lines.join(" ")).toContain("effects are unknown")

  // The person sees what would run again: the command for a shell call, bounded and visible characters otherwise.
  const shell = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["shell"],
    metadata: { tool: "shell", input: { command: "rm -rf build\n\u001b[2Jecho done" } },
  })
  expect(shell.lines[0]).toBe("$ rm -rf build\\x0a\\x1b[2Jecho done")
  // Other arguments of a shell call are not hidden behind the command, each on its own line.
  const withOptions = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["shell"],
    metadata: { tool: "shell", input: { command: "make", workdir: "/prod", timeout: 600000, background: true } },
  })
  expect(withOptions.lines.slice(0, 4)).toEqual(["$ make", 'workdir: "/prod"', "timeout: 600000", "background: true"])
  // A tool that merely has a `command` field is not presented as a shell command.
  const other = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["deploy"],
    metadata: { tool: "deploy", input: { command: "ship", target: "prod" } },
  })
  expect(other.lines.slice(0, 2)).toEqual(['command: "ship"', 'target: "prod"'])
  // A very long value is cut on its own line and cannot push the others out of view.
  const long = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["edit"],
    metadata: { tool: "edit", input: { filePath: "/src/a.ts", newString: "x".repeat(2000), dryRun: false } },
  })
  expect(long.lines[0]).toBe('filePath: "/src/a.ts"')
  expect(long.lines[1]).toContain("more characters")
  expect(long.lines[1]!.length).toBeLessThan(420)
  expect(long.lines[2]).toBe("dryRun: false")
  // Many arguments: the ones that change where or how long it runs come first, and the overflow is counted above them.
  const many = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["deploy"],
    metadata: {
      tool: "deploy",
      input: { ...Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`a${index}`, index])), timeout: 5, workdir: "/prod" },
    },
  })
  expect(many.lines[0]).toBe("… 14 more arguments not shown; the full call is in the session")
  expect(many.lines.slice(1, 3)).toEqual(['workdir: "/prod"', "timeout: 5"])
  expect(many.lines.length).toBeLessThanOrEqual(1 + 8 + 1)
  // Invisible and direction-changing characters are shown, not applied.
  const hidden = permissionPresentation({
    action: "repeat_interrupted",
    resources: ["shell"],
    metadata: { tool: "shell", input: { command: "echo \u202egnp.exe\u200b ok\u2028x" } },
  })
  expect(hidden.lines[0]).toBe("$ echo \\u{202e}gnp.exe\\u{200b} ok\\u{2028}x")
  expect(hidden.lines[0]).not.toMatch(/[\u202e\u200b\u2028]/)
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
