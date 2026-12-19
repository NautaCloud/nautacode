import { translate, type Lang } from "./i18n"

export type ConnectionState = "healthy" | "degraded" | "disconnected" | "recovering"

// Words as well as a glyph, so the state is not carried by color alone.
const marks: Record<Exclude<ConnectionState, "healthy">, string> = {
  degraded: "⚠",
  disconnected: "✖",
  recovering: "↻",
}

const keys = {
  degraded: "connection.degraded",
  disconnected: "connection.disconnected",
  recovering: "connection.recovering",
} as const

export type Notice = {
  readonly provider: string
  readonly state: Exclude<ConnectionState, "healthy">
  readonly text: string
}

// A disconnected provider matters more than a degraded or recovering one.
const rank: Record<Exclude<ConnectionState, "healthy">, number> = { disconnected: 3, degraded: 2, recovering: 1 }

/** The one notice worth showing for the providers seen so far, or nothing when all are healthy. */
export function pick(
  states: Readonly<Record<string, ConnectionState>>,
  lang: Lang,
  preferred?: string,
): Notice | undefined {
  const unhealthy = Object.entries(states).flatMap(([provider, state]) =>
    state === "healthy" ? [] : [{ provider, state }],
  )
  if (unhealthy.length === 0) return undefined
  const best = unhealthy.reduce((left, right) => {
    if (left.provider === preferred) return left
    if (right.provider === preferred) return right
    return rank[right.state] > rank[left.state] ? right : left
  })
  return {
    provider: best.provider,
    state: best.state,
    text: `${marks[best.state]} ${translate(lang, keys[best.state], { provider: best.provider })}`,
  }
}
