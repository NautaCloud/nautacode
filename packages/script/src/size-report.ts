// Repository and artifact size report (NC-031). Pure functions; script/size-report.ts adds git and filesystem wiring.
import { gzipSync } from "node:zlib"

export type TreeEntry = { readonly path: string; readonly bytes: number }

export type TreeSummary = {
  readonly files: number
  readonly bytes: number
  readonly largest: readonly TreeEntry[]
  readonly byTopDirectory: readonly (readonly [string, number])[]
}

/** Parses `git ls-tree -r -l <ref>` output (mode type sha size<TAB>path). Submodules and links report `-` for size. */
export function parseLsTree(text: string): TreeEntry[] {
  const entries: TreeEntry[] = []
  for (const line of text.split("\n")) {
    const tab = line.indexOf("\t")
    if (tab < 0) continue
    const meta = line.slice(0, tab).trim().split(/\s+/)
    const bytes = Number(meta[3])
    if (meta[1] !== "blob" || !Number.isFinite(bytes)) continue
    entries.push({ path: line.slice(tab + 1), bytes })
  }
  return entries
}

export function summarize(entries: readonly TreeEntry[], limit = 10): TreeSummary {
  const directories = new Map<string, number>()
  for (const entry of entries) {
    const parts = entry.path.split("/")
    const key = parts.length > 2 && parts[0] === "packages" ? `${parts[0]}/${parts[1]}` : (parts[0] ?? "")
    directories.set(key, (directories.get(key) ?? 0) + entry.bytes)
  }
  return {
    files: entries.length,
    bytes: entries.reduce((total, entry) => total + entry.bytes, 0),
    largest: [...entries].sort((left, right) => right.bytes - left.bytes).slice(0, limit),
    byTopDirectory: [...directories].sort((left, right) => right[1] - left[1]).slice(0, limit),
  }
}

export type Artifact = { readonly name: string; readonly bytes: number; readonly gzipBytes: number }

export function measureArtifact(name: string, bytes: Uint8Array): Artifact {
  return { name, bytes: bytes.byteLength, gzipBytes: gzipSync(bytes, { level: 6 }).byteLength }
}

export const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`

const signed = (bytes: number) => (bytes === 0 ? mb(0) : `${bytes > 0 ? "+" : "-"}${mb(Math.abs(bytes))}`)
const count = (delta: number) => (delta > 0 ? `+${delta}` : String(delta))

export function format(input: {
  readonly head: TreeSummary
  readonly base?: TreeSummary
  readonly baseRef?: string
  readonly artifacts?: readonly Artifact[]
}) {
  const lines = ["## Size report", ""]
  lines.push("| | Files | Tracked size |", "|---|---:|---:|")
  if (input.base) {
    lines.push(`| \`${input.baseRef ?? "base"}\` | ${input.base.files} | ${mb(input.base.bytes)} |`)
    lines.push(`| head | ${input.head.files} | ${mb(input.head.bytes)} |`)
    lines.push(
      `| change | ${count(input.head.files - input.base.files)} | ${signed(input.head.bytes - input.base.bytes)} |`,
    )
  } else {
    lines.push(`| head | ${input.head.files} | ${mb(input.head.bytes)} |`)
  }
  lines.push("", "Tracked size is the sum of blob sizes in the tree, not the size of `.git` or of a clone.", "")
  lines.push("### Largest files", "", "| File | Size |", "|---|---:|")
  for (const entry of input.head.largest) lines.push(`| \`${entry.path}\` | ${mb(entry.bytes)} |`)
  lines.push("", "### By directory", "", "| Directory | Size |", "|---|---:|")
  for (const [directory, bytes] of input.head.byTopDirectory) lines.push(`| \`${directory}\` | ${mb(bytes)} |`)
  if (input.artifacts?.length) {
    lines.push("", "### Artifacts", "", "| Artifact | Size | gzip -6 |", "|---|---:|---:|")
    for (const artifact of input.artifacts) {
      lines.push(`| \`${artifact.name}\` | ${mb(artifact.bytes)} | ${mb(artifact.gzipBytes)} |`)
    }
  }
  return lines.join("\n") + "\n"
}
