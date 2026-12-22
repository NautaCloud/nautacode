import { describe, expect, test } from "bun:test"
import { pick, type ConnectionState } from "../../src/util/connection-notice"
import { catalogs, detect, errorHints, placeholders, translate, type Key } from "../../src/util/i18n"

const keys = Object.keys(catalogs.en) as Key[]

describe("i18n catalog", () => {
  test("Spanish has every key English has, and nothing else", () => {
    expect(Object.keys(catalogs.es).sort()).toEqual([...keys].sort())
  })

  test("both languages use the same placeholders for every message", () => {
    for (const key of keys) expect({ key, placeholders: placeholders(catalogs.es[key]) }).toEqual({ key, placeholders: placeholders(catalogs.en[key]) })
  })

  test("no message is empty and Spanish differs from English", () => {
    for (const key of keys) {
      expect(catalogs.en[key].length).toBeGreaterThan(0)
      expect(catalogs.es[key].length).toBeGreaterThan(0)
      expect(catalogs.es[key]).not.toBe(catalogs.en[key])
    }
  })

  test("fills placeholders and leaves unknown ones visible instead of dropping them", () => {
    expect(translate("en", "retry.in", { seconds: 7 })).toBe("Retrying in 7s")
    expect(translate("es", "retry.in", { seconds: 7 })).toBe("Reintentando en 7 s")
    expect(translate("en", "retry.in")).toBe("Retrying in {seconds}s")
  })

  test("detects Spanish from NAUTACODE_LANG, LC_ALL, LC_MESSAGES or LANG, else English", () => {
    expect(detect({ LANG: "es_CU.UTF-8" })).toBe("es")
    expect(detect({ LC_ALL: "es_ES", LANG: "en_US.UTF-8" })).toBe("es")
    expect(detect({ NAUTACODE_LANG: "en", LANG: "es_CU.UTF-8" })).toBe("en")
    expect(detect({ LANG: "en_US.UTF-8" })).toBe("en")
    expect(detect({})).toBe("en")
  })
})

describe("error hints", () => {
  test("adds nothing in English, where the server message already says it", () => {
    expect(errorHints("en", { type: "provider.transport", message: "x" })).toEqual([])
    // Only a cut response gets a line in English, since the server's message already says the rest.
    expect(errorHints("en", { type: "provider.transport", message: "Connection lost while reading the response: ECONNRESET" })).toEqual([
      catalogs.en["hint.incomplete"],
    ])
    expect(errorHints("es", { type: "provider.transport", message: "Connection lost while reading the response: ECONNRESET" })).toEqual([
      catalogs.es["hint.incomplete"],
      catalogs.es["hint.transport"],
    ])
  })

  test("adds a Spanish hint for connection, rate limit, credential and quota errors", () => {
    expect(errorHints("es", { type: "provider.transport", message: "x" })).toEqual([catalogs.es["hint.transport"]])
    expect(errorHints("es", { type: "provider.rate-limit", message: "x" })).toEqual([catalogs.es["hint.rateLimit"]])
    expect(errorHints("es", { type: "provider.auth", message: "x" })).toEqual([catalogs.es["hint.auth"]])
    expect(errorHints("es", { type: "provider.quota", message: "x" })).toEqual([catalogs.es["hint.quota"]])
    expect(errorHints("es", { type: "budget.exhausted", message: "x" })).toEqual([catalogs.es["hint.budget"]])
    expect(errorHints("es", { type: "request.declined", message: "x" })).toEqual([catalogs.es["hint.declined"]])
  })

  test("adds the charge warning when the server says a retry can be charged again", () => {
    const message = "link dropped\n\nThe provider may already have processed this request, so retrying can be charged again."
    expect(errorHints("es", { type: "provider.transport", message })).toEqual([
      catalogs.es["hint.transport"],
      catalogs.es["hint.charge"],
    ])
  })

  test("adds nothing for an error type it does not know", () => {
    expect(errorHints("es", { type: "tool.execution", message: "x" })).toEqual([])
  })
})

describe("connection notice", () => {
  const states = (value: Record<string, ConnectionState>) => value

  test("shows nothing when every provider is healthy or none was seen", () => {
    expect(pick(states({}), "en")).toBeUndefined()
    expect(pick(states({ a: "healthy", b: "healthy" }), "en")).toBeUndefined()
  })

  test("names the provider and the state with a glyph and words, in either language", () => {
    expect(pick(states({ acme: "degraded" }), "en")?.text).toBe("⚠ Trouble reaching acme. Trying again.")
    expect(pick(states({ acme: "disconnected" }), "es")?.text).toContain("✖ Sin conexión con acme.")
    expect(pick(states({ acme: "recovering" }), "en")?.text).toContain("↻ acme answered again")
  })

  test("the most serious provider wins, and the preferred provider wins over it", () => {
    const all = states({ a: "degraded", b: "disconnected", c: "recovering" })
    expect(pick(all, "en")?.provider).toBe("b")
    expect(pick(all, "en", "a")?.provider).toBe("a")
    // A healthy preferred provider does not hide a problem elsewhere.
    expect(pick(states({ a: "healthy", b: "degraded" }), "en", "a")?.provider).toBe("b")
  })
})
