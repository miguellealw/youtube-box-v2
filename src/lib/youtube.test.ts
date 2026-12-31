import { afterEach, describe, expect, it, vi } from "vitest"
import { fetchVideosByIds } from "./youtube"

type Overrides = {
  duration?: string
  snippet?: Record<string, unknown>
  liveStreamingDetails?: { scheduledStartTime: string }
}

const landscape = { high: { url: "thumb", width: 480, height: 360 } }

/** Runs one fake API item through the real classification. */
async function classify(overrides: Overrides = {}) {
  const item = {
    id: "video",
    contentDetails: { duration: overrides.duration ?? "PT10M" },
    snippet: {
      title: "Title",
      thumbnails: landscape,
      liveBroadcastContent: "none",
      ...overrides.snippet,
    },
    liveStreamingDetails: overrides.liveStreamingDetails,
  }
  vi.stubGlobal("fetch", async () => Response.json({ items: [item] }))
  const [video] = await fetchVideosByIds("token", ["video"])
  return video
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("video durations", () => {
  it.each([
    ["PT45S", 45],
    ["PT10M", 600],
    ["PT1H2M3S", 3723],
    ["P1DT1S", 86401],
  ])("parses %s", async (duration, seconds) => {
    expect((await classify({ duration })).durationSeconds).toBe(seconds)
  })

  it("leaves an unknown duration unset rather than calling it a Short", async () => {
    const video = await classify({ duration: "P0D" })

    expect(video.durationSeconds).toBeUndefined()
    expect(video.isShort).toBe(false)
  })
})

describe("Shorts classification", () => {
  it("counts up to three minutes as a Short", async () => {
    expect((await classify({ duration: "PT3M" })).isShort).toBe(true)
    expect((await classify({ duration: "PT3M1S" })).isShort).toBe(false)
  })

  it.each([
    ["a #shorts description", { description: "clip #Shorts" }],
    ["a shorts tag", { tags: ["Shorts"] }],
    [
      "a portrait thumbnail",
      { thumbnails: { high: { url: "t", width: 360, height: 480 } } },
    ],
  ])("treats a long video with %s as a Short", async (_name, snippet) => {
    expect((await classify({ snippet })).isShort).toBe(true)
  })

  it("never treats a live or upcoming broadcast as a Short", async () => {
    const video = await classify({
      duration: "P0D",
      snippet: { liveBroadcastContent: "upcoming", tags: ["shorts"] },
      liveStreamingDetails: { scheduledStartTime: "2026-07-01T00:00:00Z" },
    })

    expect(video.isShort).toBe(false)
    expect(video.liveStatus).toBe("upcoming")
    expect(video.scheduledStartTime).toBe("2026-07-01T00:00:00Z")
  })
})
