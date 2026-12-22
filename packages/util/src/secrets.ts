export * as Secrets from "./secrets.js"

// Finds well-known credential formats in text and replaces them with `[REDACTED:<kind>]` before a request leaves the
// machine (NC-027). It is opt-in and best effort. The detectors are anchored on distinctive prefixes and lengths, so a
// match is almost always a real credential (a token may end in `-` or `_`, so the end is checked with a lookahead,
// not a word boundary); that precision is bought with coverage: a secret with no recognizable
// format (a password in a config file, an internal token) is NOT found. Do not rely on it as a security control.

import { SESSION_HEADER } from "./transfer.js"

type Fetch = (input: Request | string | URL, init?: RequestInit) => Promise<Response>

export type Detector = { readonly kind: string; readonly pattern: RegExp }

export const detectors: ReadonlyArray<Detector> = [
  { kind: "aws-access-key", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { kind: "github-token", pattern: /\bgh[pousr]_[A-Za-z0-9]{36,255}\b/g },
  { kind: "github-token", pattern: /\bgithub_pat_[A-Za-z0-9_]{22,255}(?![A-Za-z0-9_-])/g },
  { kind: "slack-token", pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}(?![A-Za-z0-9_-])/g },
  { kind: "google-api-key", pattern: /\bAIza[0-9A-Za-z_-]{35}(?![A-Za-z0-9_-])/g },
  { kind: "anthropic-key", pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}(?![A-Za-z0-9_-])/g },
  { kind: "openai-key", pattern: /\bsk-proj-[A-Za-z0-9_-]{20,}(?![A-Za-z0-9_-])/g },
  { kind: "openai-key", pattern: /\bsk-[A-Za-z0-9]{32,}\b/g },
  { kind: "stripe-key", pattern: /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { kind: "gitlab-token", pattern: /\bglpat-[A-Za-z0-9_-]{20,}(?![A-Za-z0-9_-])/g },
  { kind: "npm-token", pattern: /\bnpm_[A-Za-z0-9]{36}\b/g },
  { kind: "jwt", pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  {
    kind: "private-key",
    pattern: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----/g,
  },
]

export type Found = Readonly<Record<string, number>>

/** `NAUTACODE_REDACT_SECRETS=1` turns redaction on. It is off by default. */
export const enabled = (env: Readonly<Record<string, string | undefined>> = process.env) =>
  ["1", "true", "yes", "on"].includes((env.NAUTACODE_REDACT_SECRETS ?? "").trim().toLowerCase())

export const count = (found: Found) => Object.values(found).reduce((total, value) => total + value, 0)

/**
 * `NAUTACODE_REDACT_SKIP=jwt,openai-key` turns off the detectors of those kinds, for a kind that keeps matching text that
 * is not a secret. Names are case-insensitive; a name that is not a kind is ignored (the kinds are the `kind` fields above).
 */
export const skippedKinds = (env: Readonly<Record<string, string | undefined>> = process.env): ReadonlySet<string> =>
  new Set(
    (env.NAUTACODE_REDACT_SKIP ?? "")
      .split(",")
      .map((name) => name.trim().toLowerCase())
      .filter((name) => detectors.some((detector) => detector.kind === name)),
  )

/** Redacts `text`. Returns the same string when nothing matched. */
export function redactText(
  text: string,
  skip: ReadonlySet<string> = skippedKinds(),
): { readonly text: string; readonly found: Found } {
  let out = text
  const found: Record<string, number> = {}
  for (const { kind, pattern } of detectors) {
    if (skip.has(kind)) continue
    out = out.replace(pattern, () => {
      found[kind] = (found[kind] ?? 0) + 1
      return `[REDACTED:${kind}]`
    })
  }
  return out === text ? { text, found: {} } : { text: out, found }
}

const merge = (into: Record<string, number>, from: Found) => {
  for (const [kind, value] of Object.entries(from)) into[kind] = (into[kind] ?? 0) + value
}

/** Redacts every string value of a JSON value (keys are left alone). Returns the same value when nothing matched. */
export function redactValue<T>(value: T): { readonly value: T; readonly found: Found } {
  const found: Record<string, number> = {}
  const skip = skippedKinds()
  const walk = (input: unknown): unknown => {
    if (typeof input === "string") {
      const result = redactText(input, skip)
      merge(found, result.found)
      return result.text
    }
    if (Array.isArray(input)) {
      let changed = false
      const next = input.map((item) => {
        const out = walk(item)
        if (out !== item) changed = true
        return out
      })
      return changed ? next : input
    }
    if (input !== null && typeof input === "object") {
      let changed = false
      const next: Record<string, unknown> = {}
      for (const [key, item] of Object.entries(input)) {
        const out = walk(item)
        if (out !== item) changed = true
        next[key] = out
      }
      return changed ? next : input
    }
    return input
  }
  const out = walk(value) as T
  return { value: out, found: out === value ? {} : found }
}

/**
 * Redacts a request body: parsed as JSON when it is JSON (so the structure stays valid), as plain text otherwise.
 * A body with nothing to redact is returned untouched, byte for byte.
 */
export function redactBody(body: string): { readonly body: string; readonly found: Found } {
  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    const result = redactText(body, skippedKinds())
    return { body: result.text, found: result.found }
  }
  const result = redactValue(parsed)
  return count(result.found) === 0 ? { body, found: {} } : { body: JSON.stringify(result.value), found: result.found }
}

const decoder = new TextDecoder()
const encoder = new TextEncoder()

export type Options = {
  /** Called with what was found in one request, so it can be counted. */
  readonly onRedacted?: (info: { readonly host: string; readonly session?: string; readonly found: Found }) => void
}

/**
 * Wraps `fetch` so the body of a model request, one that carries the session header, is redacted. Anything else, other
 * requests, streaming bodies and requests given as a `Request` object, passes through unchanged. If redaction itself
 * fails the request is **not sent** (it never goes out unredacted); a failure only in the counting callback is ignored.
 */
export const wrap =
  (fetch: Fetch, options: Options = {}): Fetch =>
  async (input, init) => {
    // Everything that can fail runs here; `fetch` itself is called once, below, whatever happens in this block.
    let redacted: RequestInit | undefined
    try {
      if (!(input instanceof Request) && init?.body !== undefined && init.body !== null) {
        const session = new Headers(init.headers).get(SESSION_HEADER) ?? undefined
        const text =
          typeof init.body === "string"
            ? init.body
            : init.body instanceof ArrayBuffer || ArrayBuffer.isView(init.body)
              ? decoder.decode(init.body as ArrayBuffer)
              : undefined
        if (session !== undefined && text !== undefined) {
          const result = redactBody(text)
          if (count(result.found) > 0) {
            const url = String(input)
            redacted = { ...init, body: typeof init.body === "string" ? result.body : encoder.encode(result.body) }
            try {
              options.onRedacted?.({ host: URL.canParse(url) ? new URL(url).host : "unknown", session, found: result.found })
            } catch {
              // Counting must never undo the redaction or block the request.
            }
          }
        }
      }
    } catch (error) {
      // The user asked for redaction, so a failure to redact must not send the request unredacted.
      throw new Error(`NautaCode could not hide secrets in this request, so it was not sent: ${error instanceof Error ? error.message : String(error)}`)
    }
    return fetch(input, redacted ?? init)
  }
