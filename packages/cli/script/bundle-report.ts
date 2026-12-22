// Groups the bytes of a Bun bundle by the package that contributed them (NC-032). The bytes are the minified size of the
// JavaScript each input adds to the bundle, before the runtime and native libraries are added by `--compile`.

export type Metafile = {
  readonly outputs: Readonly<Record<string, { readonly inputs: Readonly<Record<string, { readonly bytesInOutput: number }>> }>>
}

/** `node_modules/@scope/name/...` and `node_modules/name/...` become the package name; anything else becomes its first two folders. */
export function owner(input: string): string {
  const normalized = input.replaceAll("\\", "/")
  const marker = normalized.lastIndexOf("node_modules/")
  if (marker !== -1) {
    const rest = normalized.slice(marker + "node_modules/".length).split("/")
    return rest[0]!.startsWith("@") ? `${rest[0]}/${rest[1] ?? ""}` : rest[0]!
  }
  const parts = normalized.replace(/^(\.\.\/)+/, "").split("/")
  return parts.slice(0, parts[0] === "packages" ? 2 : 1).join("/")
}

export function summarize(metafile: Metafile): Array<{ readonly name: string; readonly bytes: number }> {
  const totals = new Map<string, number>()
  for (const output of Object.values(metafile.outputs))
    for (const [input, value] of Object.entries(output.inputs)) totals.set(owner(input), (totals.get(owner(input)) ?? 0) + value.bytesInOutput)
  return [...totals].map(([name, bytes]) => ({ name, bytes })).sort((left, right) => right.bytes - left.bytes || left.name.localeCompare(right.name))
}

export function format(rows: ReturnType<typeof summarize>, top = 40): string {
  const total = rows.reduce((sum, row) => sum + row.bytes, 0)
  const lines = rows.slice(0, top).map((row) => `${(row.bytes / 1_000_000).toFixed(2).padStart(8)} MB  ${((row.bytes / total) * 100).toFixed(1).padStart(5)}%  ${row.name}`)
  return [`bundled JavaScript: ${(total / 1_000_000).toFixed(2)} MB in ${rows.length} packages`, ...lines].join("\n")
}
