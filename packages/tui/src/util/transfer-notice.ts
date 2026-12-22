import { translate, type Lang } from "./i18n"

export type Totals = { readonly sent: number; readonly received: number; readonly unmeasured?: number; readonly redacted?: number; readonly redactedKinds?: Readonly<Record<string, number>> }

const truthy = (value: string | undefined) => ["1", "true", "yes", "on"].includes((value ?? "").trim().toLowerCase())

/** `NAUTACODE_LOW_BANDWIDTH` turns the data line on; `NAUTACODE_DATA_WARN_MB` sets a warning threshold in megabytes. */
export function settings(env: Readonly<Record<string, string | undefined>> = process.env) {
  const raw = env.NAUTACODE_DATA_WARN_MB?.trim()
  const megabytes = raw === undefined || raw === "" ? undefined : Number(raw)
  const thresholdBytes = megabytes !== undefined && Number.isFinite(megabytes) && megabytes > 0 ? megabytes * 1024 * 1024 : undefined
  const redacting = truthy(env.NAUTACODE_REDACT_SECRETS)
  return { show: truthy(env.NAUTACODE_LOW_BANDWIDTH) || thresholdBytes !== undefined, thresholdBytes, redacting }
}

/** 1024-based sizes, one decimal above kilobytes: `0 B`, `340 KB`, `1.2 MB`. */
export function bytes(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0 B"
  if (value < 1024) return `${Math.round(value)} B`
  const units = ["KB", "MB", "GB"]
  let size = value / 1024
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit++
  }
  return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
}

export type Notice = { readonly line?: string; readonly warning?: string; readonly redaction?: string }

/** The data line, and a warning once the session passed the threshold. Nothing when the feature is off. */
export function describe(
  totals: Totals | undefined,
  lang: Lang,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Notice | undefined {
  const config = settings(env)
  if ((!config.show && !config.redacting) || totals === undefined) return undefined
  const used = totals.sent + totals.received
  return {
    ...(config.show
      ? { line: translate(lang, "transfer.line", { sent: bytes(totals.sent), received: bytes(totals.received) }) }
      : {}),
    ...(config.show && config.thresholdBytes !== undefined && used >= config.thresholdBytes
      ? { warning: translate(lang, "transfer.warn", { used: bytes(used), limit: bytes(config.thresholdBytes) }) }
      : {}),
    // Shown whenever hiding is on, even at zero, so the user can see it is active.
    ...(config.redacting ? { redaction: redactionLine(lang, totals) } : {}),
  }
}

/** The count, then which kinds were hidden when any were (names only, never values). */
function redactionLine(lang: Lang, totals: Totals) {
  const count = totals.redacted ?? 0
  const kinds = Object.entries(totals.redactedKinds ?? {})
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([kind, value]) => `${kind} ×${value}`)
    .join(", ")
  return kinds === "" ? translate(lang, "transfer.redacted", { count }) : translate(lang, "transfer.redacted.kinds", { count, kinds })
}
