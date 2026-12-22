import { describe, expect, test } from "bun:test"
import { LONG_OUTAGE_MS, tracker } from "../../src/util/outage"

describe("long outage tracker", () => {
  test("reports the minutes once, when a long outage has ended and the provider is confirmed healthy", () => {
    const track = tracker()
    expect(track.observe("p", "degraded", 0)).toBeUndefined()
    expect(track.observe("p", "disconnected", 1_000)).toBeUndefined()
    expect(track.observe("p", "recovering", 1_000 + 7 * 60_000 + 30_000)).toBeUndefined()
    expect(track.observe("p", "healthy", 1_000 + 7 * 60_000 + 30_000)).toBe(7)
    // Only once.
    expect(track.observe("p", "healthy", 1_000 + 8 * 60_000)).toBeUndefined()
  })

  test("a short outage reports nothing", () => {
    const track = tracker()
    track.observe("p", "disconnected", 0)
    expect(track.observe("p", "healthy", LONG_OUTAGE_MS - 1)).toBeUndefined()
  })

  test("keeps the start of the outage across repeated disconnected events and tracks providers apart", () => {
    const track = tracker()
    track.observe("a", "disconnected", 0)
    track.observe("a", "disconnected", 4 * 60_000)
    track.observe("b", "disconnected", 5 * 60_000)
    expect(track.observe("b", "healthy", 6 * 60_000)).toBeUndefined()
    expect(track.observe("a", "healthy", 6 * 60_000)).toBe(6)
  })

  test("a provider that was never disconnected reports nothing", () => {
    expect(tracker().observe("p", "healthy", 10 * LONG_OUTAGE_MS)).toBeUndefined()
  })
})
