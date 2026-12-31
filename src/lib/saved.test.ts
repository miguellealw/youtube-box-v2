import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { daysLeft, parseVideoId, SAVED_TTL_DAYS, savedCutoff } from "./saved"

describe("parseVideoId", () => {
  const id = "dQw4w9WgXcQ"

  it.each([
    `https://www.youtube.com/watch?v=${id}&t=30`,
    `youtube.com/watch?v=${id}`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://music.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://youtube.com/shorts/${id}`,
    `https://youtube.com/live/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `  https://youtu.be/${id}  `,
  ])("reads the ID from %s", (link) => {
    expect(parseVideoId(link)).toBe(id)
  })

  it.each([
    "",
    "not a link",
    `https://example.com/watch?v=${id}`,
    "https://youtube.com/watch?v=tooshort",
    "https://youtube.com/@channel",
  ])("rejects %j", (link) => {
    expect(parseVideoId(link)).toBeNull()
  })
})

describe("saved video expiry", () => {
  const now = new Date("2026-06-15T12:00:00Z")
  const day = 24 * 60 * 60 * 1000
  const daysAgo = (n: number) => new Date(now.getTime() - n * day)

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("puts the cutoff one TTL in the past", () => {
    expect(savedCutoff()).toEqual(daysAgo(SAVED_TTL_DAYS))
  })

  it("counts down from the full TTL, rounding up", () => {
    expect(daysLeft(now)).toBe(SAVED_TTL_DAYS)
    expect(daysLeft(daysAgo(SAVED_TTL_DAYS - 0.1))).toBe(1)
  })
})
