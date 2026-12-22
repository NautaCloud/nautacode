import { describe, expect, test } from "bun:test"
import { bytes, describe as notice, settings } from "../../src/util/transfer-notice"

const MB = 1024 * 1024

describe("bytes", () => {
  test("formats sizes with 1024-based units", () => {
    expect(bytes(0)).toBe("0 B")
    expect(bytes(512)).toBe("512 B")
    expect(bytes(1024)).toBe("1 KB")
    expect(bytes(340 * 1024)).toBe("340 KB")
    expect(bytes(1.2 * MB)).toBe("1.2 MB")
    expect(bytes(250 * MB)).toBe("250 MB")
    expect(bytes(3 * 1024 * MB)).toBe("3.0 GB")
  })

  test("never prints NaN or a negative size", () => {
    expect(bytes(Number.NaN)).toBe("0 B")
    expect(bytes(-5)).toBe("0 B")
    expect(bytes(Number.POSITIVE_INFINITY)).toBe("0 B")
  })
})

describe("settings", () => {
  test("is off by default", () => {
    expect(settings({})).toEqual({ show: false, thresholdBytes: undefined, redacting: false })
  })

  test("low bandwidth shows the line; a threshold shows it too and is read in megabytes", () => {
    expect(settings({ NAUTACODE_LOW_BANDWIDTH: "1" })).toEqual({ show: true, thresholdBytes: undefined, redacting: false })
    expect(settings({ NAUTACODE_DATA_WARN_MB: "50" })).toEqual({ show: true, thresholdBytes: 50 * MB, redacting: false })
    expect(settings({ NAUTACODE_DATA_WARN_MB: "0.5" }).thresholdBytes).toBe(0.5 * MB)
  })

  test("an invalid threshold is ignored, never a zero or negative one", () => {
    for (const value of ["", "abc", "0", "-3", "NaN"]) expect(settings({ NAUTACODE_DATA_WARN_MB: value })).toEqual({ show: false, thresholdBytes: undefined, redacting: false })
  })
})

describe("describe", () => {
  const totals = { sent: 12 * 1024, received: 340 * 1024 }

  test("shows nothing when the feature is off or there is no data yet", () => {
    expect(notice(totals, "en", {})).toBeUndefined()
    expect(notice(undefined, "en", { NAUTACODE_LOW_BANDWIDTH: "1" })).toBeUndefined()
  })

  test("shows the line in English and Spanish", () => {
    const env = { NAUTACODE_LOW_BANDWIDTH: "1" }
    expect(notice(totals, "en", env)).toEqual({ line: "Data this session: ↑ 12 KB sent, ↓ 340 KB received" })
    expect(notice(totals, "es", env)?.line).toBe("Datos de esta sesión: ↑ 12 KB enviados, ↓ 340 KB recibidos")
  })

  test("warns once the session reaches the threshold, saying the count is NautaCode's own", () => {
    const env = { NAUTACODE_DATA_WARN_MB: "1" }
    expect(notice({ sent: 100, received: 100 }, "en", env)?.warning).toBeUndefined()
    const over = notice({ sent: 400 * 1024, received: 700 * 1024 }, "en", env)
    expect(over?.warning).toContain("1.1 MB")
    expect(over?.warning).toContain("1.0 MB")
    expect(over?.warning).toContain("not your carrier's")
    expect(notice({ sent: 400 * 1024, received: 700 * 1024 }, "es", env)?.warning).toContain("no la de tu operadora")
  })

  test("a total exactly at the threshold warns", () => {
    expect(notice({ sent: 0, received: MB }, "en", { NAUTACODE_DATA_WARN_MB: "1" })?.warning).toBeDefined()
  })
})

describe("redaction line", () => {
  test("shows whenever hiding is on, even with nothing hidden, in both languages", () => {
    const env = { NAUTACODE_REDACT_SECRETS: "1" }
    expect(notice({ sent: 1, received: 1, redacted: 0 }, "en", env)).toEqual({
      redaction: "Secret hiding is on: 0 possible secrets hidden from the provider so far (best effort).",
    })
    expect(notice({ sent: 1, received: 1, redacted: 4 }, "es", env)?.redaction).toContain("4 posibles secretos ocultados")
  })

  test("names the kinds that were hidden, most first, and never anything else", () => {
    const env = { NAUTACODE_REDACT_SECRETS: "1" }
    const totals = { sent: 1, received: 1, redacted: 4, redactedKinds: { jwt: 1, "aws-access-key": 3 } }
    expect(notice(totals, "en", env)?.redaction).toBe(
      "Secret hiding is on: 4 possible secrets hidden from the provider so far (best effort): aws-access-key ×3, jwt ×1.",
    )
    expect(notice(totals, "es", env)?.redaction).toContain("aws-access-key ×3, jwt ×1")
  })

  test("is absent when hiding is off, and does not turn the data line on", () => {
    expect(notice({ sent: 1, received: 1, redacted: 4 }, "en", {})).toBeUndefined()
    expect(notice({ sent: 1, received: 1, redacted: 4 }, "en", { NAUTACODE_REDACT_SECRETS: "1" })?.line).toBeUndefined()
  })

  test("sits next to the data line when both are on", () => {
    const both = notice({ sent: 1024, received: 1024, redacted: 2 }, "en", { NAUTACODE_REDACT_SECRETS: "1", NAUTACODE_LOW_BANDWIDTH: "1" })
    expect(both?.line).toContain("↑ 1 KB")
    expect(both?.redaction).toContain("2 possible secrets")
  })
})
