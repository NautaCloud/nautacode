export * as Transfer from "./transfer.js"

// Counts the payload NautaCode sends to and receives from remote hosts (NC-012, NC-024). It measures request and
// response *bodies* as the program sees them: response bytes are counted after the runtime decompresses them, and
// headers, TLS and TCP overhead are not counted, so these are not the bytes on the wire and not what a carrier bills.
// Measuring never changes or fails a request: any error inside it is swallowed.

// `RequestInfo | URL`, spelled out because not every runtime declares `RequestInfo` globally.
type Fetch = (input: Request | string | URL, init?: RequestInit) => Promise<Response>

/** The request header that carries the session id; requests that have it are counted per session. */
export const SESSION_HEADER = "x-nautacode-session-id"

export type Totals = {
  /** Requests started, whether or not they succeeded. */
  readonly requests: number
  /** Request body bytes. */
  readonly sent: number
  /** Response body bytes that reached the caller, including those of a response that was cut short. */
  readonly received: number
  /** Requests whose body size could not be known up front (streams, form data). Their bytes are not in `sent`. */
  readonly unmeasured: number
  /** Possible secrets hidden from requests before they left the machine (see `secrets.ts`). */
  readonly redacted: number
}

export const empty: Totals = { requests: 0, sent: 0, received: 0, unmeasured: 0, redacted: 0 }

export type Key = { readonly host: string; readonly session?: string }

export interface Meter {
  readonly total: () => Totals
  readonly bySession: () => ReadonlyMap<string, Totals>
  readonly byHost: () => ReadonlyMap<string, Totals>
  /** Called after every change with the key it touched. Returns an unsubscribe function. */
  readonly subscribe: (listener: (key: Key) => void) => () => void
  readonly add: (key: Key, delta: Partial<Totals>) => void
  /** Which kinds of secret were hidden for a session, and how many of each. Names only, never a value. */
  readonly addKinds: (session: string, found: Readonly<Record<string, number>>) => void
  readonly kindsBySession: () => ReadonlyMap<string, Readonly<Record<string, number>>>
  /** Loads totals saved by an earlier run into the sessions and the total. Listeners are not told; hosts are not restored. */
  readonly restore: (saved: Readonly<Record<string, Partial<Totals>>>, savedKinds?: Readonly<Record<string, Readonly<Record<string, number>>>>) => void
  readonly reset: () => void
}

const sum = (left: Totals, delta: Partial<Totals>): Totals => ({
  requests: left.requests + (delta.requests ?? 0),
  sent: left.sent + (delta.sent ?? 0),
  received: left.received + (delta.received ?? 0),
  unmeasured: left.unmeasured + (delta.unmeasured ?? 0),
  redacted: left.redacted + (delta.redacted ?? 0),
})

export function make(): Meter {
  let total = empty
  const sessions = new Map<string, Totals>()
  const hosts = new Map<string, Totals>()
  const kinds = new Map<string, Record<string, number>>()
  const listeners = new Set<(key: Key) => void>()
  return {
    total: () => total,
    bySession: () => new Map(sessions),
    byHost: () => new Map(hosts),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    add: (key, delta) => {
      total = sum(total, delta)
      hosts.set(key.host, sum(hosts.get(key.host) ?? empty, delta))
      if (key.session !== undefined) sessions.set(key.session, sum(sessions.get(key.session) ?? empty, delta))
      for (const listener of listeners) {
        try {
          listener(key)
        } catch {
          // A listener must not be able to break a request.
        }
      }
    },
    addKinds: (session, found) => {
      const current = kinds.get(session) ?? {}
      for (const [kind, value] of Object.entries(found)) current[kind] = (current[kind] ?? 0) + value
      kinds.set(session, current)
    },
    kindsBySession: () => new Map([...kinds].map(([session, value]) => [session, { ...value }])),
    restore: (saved, savedKinds = {}) => {
      const clean = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0)
      for (const [session, value] of Object.entries(saved)) {
        const delta = {
          requests: clean(value.requests),
          sent: clean(value.sent),
          received: clean(value.received),
          unmeasured: clean(value.unmeasured),
          redacted: clean(value.redacted),
        }
        total = sum(total, delta)
        sessions.set(session, sum(sessions.get(session) ?? empty, delta))
      }
      for (const [session, value] of Object.entries(savedKinds)) {
        const current = kinds.get(session) ?? {}
        for (const [kind, count] of Object.entries(value)) current[kind] = (current[kind] ?? 0) + clean(count)
        kinds.set(session, current)
      }
    },
    reset: () => {
      kinds.clear()
      total = empty
      sessions.clear()
      hosts.clear()
    },
  }
}

/** The meter of this process. */
export const meter = make()

const encoder = new TextEncoder()

/** The byte size of a request body, or `undefined` when it is a stream or other body whose size is not known. */
export function bodySize(body: unknown): number | undefined {
  if (body === undefined || body === null) return 0
  if (typeof body === "string") return encoder.encode(body).byteLength
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) return body.byteLength
  if (typeof Blob !== "undefined" && body instanceof Blob) return body.size
  if (body instanceof URLSearchParams) return encoder.encode(body.toString()).byteLength
  return undefined
}

const keyOf = (input: Request | string | URL, init?: RequestInit): Key => {
  const url = input instanceof Request ? input.url : String(input)
  const host = URL.canParse(url) ? new URL(url).host : "unknown"
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
  const session = headers.get(SESSION_HEADER) ?? undefined
  return session === undefined ? { host } : { host, session }
}

/** Wraps `fetch` so the bytes it moves are added to `target`. The wrapped fetch behaves exactly like the original. */
export const measure =
  (fetch: Fetch, target: Meter = meter): Fetch =>
  async (input, init) => {
    let key: Key | undefined
    try {
      key = keyOf(input, init)
      const size =
        input instanceof Request && init?.body === undefined ? (input.body === null ? 0 : undefined) : bodySize(init?.body)
      const declared = input instanceof Request ? Number(input.headers.get("content-length")) : Number.NaN
      const known = size ?? (Number.isFinite(declared) && declared > 0 ? declared : undefined)
      target.add(key, known === undefined ? { requests: 1, unmeasured: 1 } : { requests: 1, sent: known })
    } catch {
      key = undefined
    }

    const response = await fetch(input, init)
    if (key === undefined || response.body === null) return response
    const counted = key
    try {
      const body = response.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            try {
              target.add(counted, { received: chunk.byteLength })
            } catch {
              // Never let measuring break the stream.
            }
            controller.enqueue(chunk)
          },
        }),
      )
      const wrapped = new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers })
      // `new Response` forgets where the response came from; keep what callers may read.
      for (const name of ["url", "redirected", "type"] as const)
        Object.defineProperty(wrapped, name, { value: response[name], configurable: true })
      return wrapped
    } catch {
      return response
    }
  }
