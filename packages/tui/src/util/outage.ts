import type { ConnectionState } from "./connection-notice"

/**
 * An outage long enough that what a person wrote before it may be out of date: files can change while the agent waits.
 * Five minutes is a judgment call, not a measured value.
 */
export const LONG_OUTAGE_MS = 5 * 60_000

/**
 * Follows each provider's connection state and reports, once, how many whole minutes an outage lasted when it ends after
 * `LONG_OUTAGE_MS` or more. The clock is the caller's, so it is testable. It only knows what this window has seen.
 */
export function tracker(threshold = LONG_OUTAGE_MS) {
  const since = new Map<string, number>()
  return {
    observe(provider: string, state: ConnectionState, now: number): number | undefined {
      if (state === "disconnected") {
        if (!since.has(provider)) since.set(provider, now)
        return undefined
      }
      const started = since.get(provider)
      // Still recovering: not over until the provider has answered again and been confirmed.
      if (state === "degraded" || state === "recovering" || started === undefined) return undefined
      since.delete(provider)
      const elapsed = now - started
      return elapsed >= threshold ? Math.floor(elapsed / 60_000) : undefined
    },
  }
}
