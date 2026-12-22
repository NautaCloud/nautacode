// Size budgets for the npm packages (NC-031). Pure functions; script/size-budget.ts adds the filesystem and exit code.

export type Budgets = { readonly limits: Readonly<Record<string, number>> }

export type Row = {
  readonly file: string
  readonly bytes: number
  /** The limit that applies, when the package has one. */
  readonly limit?: number
  readonly status: "ok" | "over" | "unbudgeted"
}

/** The budget key of a tarball: its name without the version, `nautacloud-nautacode-cli-darwin-arm64-0.1.0-rc.1.tgz` is `nautacloud-nautacode-cli-darwin-arm64`. */
export const keyOf = (file: string) => file.replace(/\.tgz$/, "").replace(/-\d+\.\d+\.\d+(?:[-+].*)?$/, "")

export function check(budgets: Budgets, sizes: Readonly<Record<string, number>>): Row[] {
  return Object.entries(sizes)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([file, bytes]) => {
      const limit = budgets.limits[keyOf(file)]
      if (limit === undefined) return { file, bytes, status: "unbudgeted" as const }
      return { file, bytes, limit, status: bytes > limit ? ("over" as const) : ("ok" as const) }
    })
}

/** A package with a budget that is not in `sizes` means the build lost it, which is as bad as growing. */
export const missing = (budgets: Budgets, sizes: Readonly<Record<string, number>>) => {
  const present = new Set(Object.keys(sizes).map(keyOf))
  return Object.keys(budgets.limits).filter((key) => !present.has(key))
}

const mb = (bytes: number) => `${(bytes / 1_000_000).toFixed(2)} MB`

export function format(rows: readonly Row[], absent: readonly string[]) {
  const lines = ["## Package size budgets", "", "| Package | Size | Limit | |", "|---|---:|---:|---|"]
  for (const row of rows)
    lines.push(
      `| \`${row.file}\` | ${mb(row.bytes)} | ${row.limit === undefined ? "none yet" : mb(row.limit)} | ${row.status === "over" ? "**OVER**" : row.status === "ok" ? "ok" : ""} |`,
    )
  for (const key of absent) lines.push(`| \`${key}\` | **missing** | | **MISSING** |`)
  lines.push(
    "",
    "A limit is raised only by editing `docs/maintainer/size-budget.json` in a pull request. Sizes use 1 MB = 1,000,000 bytes.",
  )
  return lines.join("\n")
}

export const failed = (rows: readonly Row[], absent: readonly string[]) => absent.length > 0 || rows.some((row) => row.status === "over")
