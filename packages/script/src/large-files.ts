// Guard against large or binary files entering the repository history (NC-041).
// Pure functions live here so they can be tested without git; script/check-large-files.ts adds the git wiring.

export const DEFAULT_MAX_BYTES = 1024 * 1024

/** Extensions that are almost always binaries or media and rarely belong in source control. */
export const BINARY_EXTENSIONS = [
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".node",
  ".wasm",
  ".bin",
  ".o",
  ".a",
  ".zip",
  ".tar",
  ".tgz",
  ".gz",
  ".xz",
  ".7z",
  ".dmg",
  ".pkg",
  ".msi",
  ".mp4",
  ".mov",
  ".webm",
  ".avi",
  ".mkv",
  ".mp3",
  ".wav",
  ".ttf",
  ".otf",
  ".woff",
  ".woff2",
] as const

export type Entry = { readonly path: string; readonly bytes: number }

export type Violation = {
  readonly path: string
  readonly reason: "size" | "extension"
  readonly bytes: number
}

/** Matches `*`, `**` and `?` globs against a repository-relative path. Lines starting with # are comments. */
export function globToRegExp(glob: string) {
  let out = ""
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob[index]
    if (char === "*") {
      if (glob[index + 1] === "*") {
        index += 1
        if (index === glob.length - 1) {
          out += ".*"
          continue
        }
        if (glob[index + 1] === "/") index += 1
        out += "(?:.*/)?"
        continue
      }
      out += "[^/]*"
      continue
    }
    if (char === "?") {
      out += "[^/]"
      continue
    }
    out += char.replace(/[.+^${}()|[\]\\]/g, "\\$&")
  }
  return new RegExp(`^${out}$`)
}

export function parseAllowlist(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map(globToRegExp)
}

export function check(
  entries: readonly Entry[],
  options: { readonly maxBytes?: number; readonly allow?: readonly RegExp[] } = {},
): Violation[] {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES
  const allow = options.allow ?? []
  const found: Violation[] = []
  for (const entry of entries) {
    if (allow.some((pattern) => pattern.test(entry.path))) continue
    const lower = entry.path.toLowerCase()
    if (BINARY_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
      found.push({ path: entry.path, reason: "extension", bytes: entry.bytes })
      continue
    }
    if (entry.bytes > maxBytes) found.push({ path: entry.path, reason: "size", bytes: entry.bytes })
  }
  return found
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`

/** English first, Spanish second, since contributors read either. */
export function format(violations: readonly Violation[], maxBytes = DEFAULT_MAX_BYTES) {
  if (violations.length === 0) return ""
  const lines = violations.map((item) =>
    item.reason === "size"
      ? `  - ${item.path} (${mb(item.bytes)} > ${mb(maxBytes)})`
      : `  - ${item.path} (${mb(item.bytes)}, binary or media extension)`,
  )
  return [
    "This change adds large or binary files. They stay in git history forever and slow every clone.",
    "Este cambio agrega archivos grandes o binarios. Quedan para siempre en el historial de git y hacen mas lento cada clone.",
    "",
    ...lines,
    "",
    "If a file is intentional, add its path or glob to .github/large-files-allowlist.txt in this PR and explain why.",
    "Si el archivo es intencional, agrega su ruta o patron a .github/large-files-allowlist.txt en este PR y explica por que.",
  ].join("\n")
}
