import { Locale } from "./locale"
import { t } from "./i18n"
import { tr, trp } from "./phrases"
import { canonicalToolName, finiteNumber, webSearchProviderLabel } from "./tool-display"

type Dict = Record<string, unknown>

export type PermissionPresentation = {
  icon: string
  title: string
  lines: string[]
  diff?: string
  patch?: string
  file?: string
}

export type PermissionPresentationInput = {
  action: string
  resources: ReadonlyArray<unknown>
  metadata?: unknown
  input?: unknown
  toolMetadata?: unknown
}

export function permissionPresentation(
  source: PermissionPresentationInput,
  formatPath: (value: string) => string = (value) => value,
): PermissionPresentation {
  const action = canonicalToolName(source.action)
  const input = normalizeInput(action, source.input)
  const metadata = { ...dict(source.toolMetadata), ...dict(source.metadata) }
  const resources = source.resources.filter((item): item is string => typeof item === "string")

  if (action === "edit") {
    const file = text(input.path) || resources[0] || ""
    const first = dict(Array.isArray(metadata.files) ? metadata.files[0] : undefined)
    const diff = text(first.patch) || text(first.diff) || text(metadata.diff) || undefined
    return {
      icon: "→",
      title: `${tr("Edit")} ${formatPath(file)}`,
      lines: [],
      diff,
      patch: diff ? undefined : text(input.patchText) || undefined,
      file,
    }
  }

  if (action === "read" || action === "list") {
    const value = text(input.path) || resources[0] || ""
    const title = tr(action === "read" ? "Read" : "List")
    return {
      icon: "→",
      title: `${title} ${formatPath(value)}`,
      lines: value ? [`${tr("Path:")} ${formatPath(value)}`] : [],
    }
  }

  if (action === "glob" || action === "grep") {
    const pattern = text(input.pattern) || resources[0] || ""
    const title = action === "glob" ? "Glob" : "Grep"
    return {
      icon: "✱",
      title: `${title} "${pattern}"`,
      lines: pattern ? [`${tr("Pattern:")} ${pattern}`] : [],
    }
  }

  if (action === "shell") {
    const command = text(input.command)
    return {
      icon: "#",
      title: tr("Shell command"),
      lines: command ? [`$ ${command}`] : resources.map((item) => `- ${item}`),
    }
  }

  if (action === "subagent") {
    const agent = text(input.agent) || "general"
    const description = text(input.description)
    return {
      icon: "#",
      title: `${tr("Subagent")} ${Locale.titlecase(agent)}`,
      lines: description ? [`◉ ${description}`] : [],
    }
  }

  if (action === "webfetch") {
    const url = text(input.url) || text(metadata.url)
    return {
      icon: "%",
      title: `WebFetch ${url}`,
      lines: url ? [`URL: ${url}`] : [],
    }
  }

  if (action === "websearch") {
    const query = text(input.query) || text(metadata.query)
    const title = webSearchProviderLabel(metadata.provider)
    return {
      icon: "◈",
      title: query ? `${title} "${query}"` : title,
      lines: query ? [`${tr("Query:")} ${query}`] : [],
    }
  }

  if (action === "lsp") {
    const file = text(input.path)
    const operation = text(input.operation) || "request"
    const line = finiteNumber(input.line)
    const character = finiteNumber(input.character)
    const position = line !== undefined && character !== undefined ? `${line}:${character}` : undefined
    return {
      icon: "→",
      title: `LSP ${operation}${file ? ` ${formatPath(file)}${position ? `:${position}` : ""}` : ""}`,
      lines: [
        ...(input.operation ? [`${tr("Operation:")} ${operation}`] : []),
        ...(file ? [`${tr("Path:")} ${formatPath(file)}`] : []),
        ...(position ? [`${tr("Position:")} ${position}`] : []),
      ],
    }
  }

  if (action === "external_directory") {
    const raw = text(metadata.parentDir) || text(metadata.filepath) || resources[0] || ""
    const directory = wildcardDirectory(raw)
    return {
      icon: "←",
      title: `${tr("Access external directory")} ${formatPath(directory)}`,
      lines: resources.map((item) => `- ${item}`),
    }
  }

  if (action === "artifact_publish") {
    return {
      icon: "↑",
      title: `Publish "${text(metadata.title)}" to ${text(metadata.destination)} (${text(metadata.visibility)})`,
      lines: [],
    }
  }

  if (action === "doom_loop") {
    return {
      icon: "⟳",
      title: tr("Continue after repeated failures"),
      lines: [tr("This keeps the session running despite repeated failures.")],
    }
  }

  // NautaCode's own questions: they must show what is being asked, not a generic tool name.
  if (action === "repeat_interrupted") {
    return {
      icon: "↻",
      title: t("permission.repeat.title", { tool: text(metadata.tool) || resources[0] || "" }),
      // What would run again, so the person is not approving a bare tool name.
      lines: [...describeArguments(text(metadata.tool) || resources[0] || "", metadata.input), t("permission.repeat.note")],
    }
  }

  if (action === "expensive_request") {
    return { icon: "$", title: t("permission.expensive.title"), lines: resources.map((item) => `- ${item}`) }
  }

  if (action === "retry_after_cut") {
    return { icon: "↻", title: t("permission.cut.title"), lines: resources.map((item) => `- ${item}`) }
  }

  if (action === "resume_after_outage") {
    return { icon: "⏸", title: t("permission.hold.title"), lines: resources.map((item) => `- ${item}`) }
  }

  if (action === "data_threshold") {
    return { icon: "↕", title: t("permission.data.title"), lines: resources.map((item) => `- ${item}`) }
  }

  return {
    icon: "⚙",
    title: `${tr("Call tool")} ${source.action}`,
    lines: [`${tr("Tool:")} ${source.action}`],
  }
}

function wildcardDirectory(value: string) {
  const wildcard = value.indexOf("*")
  if (wildcard === -1) return value
  const prefix = value.slice(0, wildcard)
  if (/^[\\/]+$/.test(prefix) || /^[A-Za-z]:[\\/]$/.test(prefix)) return prefix
  return prefix.replace(/[\\/]+$/, "")
}

export function permissionAlwaysLines(input: { action: string; save?: ReadonlyArray<string> }): string[] {
  const save = input.save ?? []
  if (save.length === 1 && save[0] === "*") {
    return [trp(`This will always allow ${input.action} for this project.`)]
  }
  return [tr("This will always allow the following patterns for this project."), ...save.map((item) => `- ${item}`)]
}

export function permissionOptionLabel(option: "once" | "always" | "reject" | "confirm" | "cancel") {
  if (option === "once") return tr("Allow once")
  if (option === "always") return tr("Always allow")
  if (option === "reject") return tr("Reject")
  if (option === "confirm") return tr("Confirm")
  return tr("Cancel")
}

function normalizeInput(action: string, value: unknown): Dict {
  const input = dict(value)
  const path = text(input.path) || text(input.filePath) || text(input.filepath)
  const agent = text(input.agent) || text(input.subagent_type)
  return {
    ...input,
    ...(["read", "edit", "list", "lsp"].includes(action) && path ? { path } : {}),
    ...(action === "subagent" && agent ? { agent } : {}),
  }
}

const COMMAND_LIMIT = 600
const ARGUMENT_LIMIT = 300
// Argument lines shown; the rest are counted in one line above them.
const ARGUMENT_LINES = 8

// Control, format (zero-width, bidirectional) and line or paragraph separator characters are shown as visible
// escapes, so neither a newline nor U+202E or U+200B can hide or reorder text in what a person is asked to approve.
function visibleBounded(raw: string, limit: number) {
  const visible = raw.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (char) => {
    const code = char.codePointAt(0) ?? 0
    return code <= 0xff ? `\\x${code.toString(16).padStart(2, "0")}` : `\\u{${code.toString(16)}}`
  })
  return visible.length > limit
    ? `${visible.slice(0, limit)}… (${visible.length - limit} more characters; the full call is in the session)`
    : visible
}

/**
 * What would run again. Only the shell tool is shown as `$ command`. Every other argument gets its own line and its own
 * bound, so a long value cannot push another one (working directory, timeout, background) out of sight.
 */
function describeArguments(tool: string, value: unknown): string[] {
  if (value === undefined) return []
  const input = dict(value)
  const entries = Object.entries(input)
  if (entries.length === 0) {
    const raw = JSON.stringify(value) ?? ""
    return raw ? [visibleBounded(raw, ARGUMENT_LIMIT)] : []
  }
  const command = text(input.command)
  const shell = canonicalToolName(tool) === "shell" && command !== ""
  // Arguments that change where or how long a call runs come first, whatever order the input had.
  const priority = ["workdir", "cwd", "timeout", "background", "path", "filePath", "url"]
  const rank = (key: string) => {
    const index = priority.indexOf(key)
    return index === -1 ? priority.length : index
  }
  const rest = entries.filter(([key]) => !(shell && key === "command")).sort((left, right) => rank(left[0]) - rank(right[0]))
  const shown = rest.slice(0, ARGUMENT_LINES)
  const hidden = rest.length - shown.length
  return [
    ...(shell ? [visibleBounded(`$ ${command}`, COMMAND_LIMIT)] : []),
    // Placed before the arguments so it cannot be pushed out of view by them.
    ...(hidden > 0 ? [`… ${hidden} more argument${hidden === 1 ? "" : "s"} not shown; the full call is in the session`] : []),
    ...shown.map(([key, item]) => visibleBounded(`${key}: ${JSON.stringify(item) ?? "undefined"}`, ARGUMENT_LIMIT)),
  ]
}

function dict(value: unknown): Dict {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return value as Dict
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}
