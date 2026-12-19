import { describe, expect, test } from "bun:test"
import { Config } from "../src/config"

// NC-026: NAUTACODE_LOW_POWER only changes defaults; it never overrides what the user configured.

const resolve = (input: Parameters<typeof Config.resolve>[0], environment: Record<string, string | undefined> = {}) =>
  Config.resolve(input, { terminalSuspend: true, environment })

describe("low-power mode", () => {
  test("is off unless NAUTACODE_LOW_POWER is set to a truthy value", () => {
    expect(Config.isLowPower({})).toBe(false)
    expect(Config.isLowPower({ NAUTACODE_LOW_POWER: "" })).toBe(false)
    expect(Config.isLowPower({ NAUTACODE_LOW_POWER: "0" })).toBe(false)
    expect(Config.isLowPower({ NAUTACODE_LOW_POWER: "no" })).toBe(false)
    for (const value of ["1", "true", "TRUE", " yes ", "on"]) expect(Config.isLowPower({ NAUTACODE_LOW_POWER: value })).toBe(true)
  })

  test("caps the frame rate at 15 instead of 60", () => {
    expect(Config.targetFps({})).toBe(60)
    expect(Config.targetFps({ NAUTACODE_LOW_POWER: "1" })).toBe(15)
  })

  test("turns animations and cursor blinking off by default", () => {
    const normal = resolve({})
    expect(normal.animations).toBeUndefined()
    expect(normal.cursor.blinking).toBe(true)
    const low = resolve({}, { NAUTACODE_LOW_POWER: "1" })
    expect(low.animations).toBe(false)
    expect(low.cursor.blinking).toBe(false)
  })

  test("what the user configured wins over the low-power default", () => {
    const low = resolve({ animations: true, cursor: { blinking: true } }, { NAUTACODE_LOW_POWER: "1" })
    expect(low.animations).toBe(true)
    expect(low.cursor.blinking).toBe(true)
  })

  test("does not touch the other resolved settings", () => {
    const normal = resolve({})
    const low = resolve({}, { NAUTACODE_LOW_POWER: "1" })
    expect(low.attention).toEqual(normal.attention)
    expect(low.leader).toEqual(normal.leader)
    expect(low.mouse).toBe(normal.mouse)
    expect(low.session).toEqual(normal.session)
    expect(low.tabs).toEqual(normal.tabs)
    expect(low.cursor.style).toBe(normal.cursor.style)
  })
})
