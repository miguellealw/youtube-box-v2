import { beforeEach, describe, expect, it, vi } from "vitest"
import { cached } from "./cache"

const redis = vi.hoisted(() => ({ get: vi.fn(), setex: vi.fn() }))

vi.mock("@upstash/redis", () => ({
  Redis: class {
    get = redis.get
    setex = redis.setex
  },
}))

beforeEach(() => {
  vi.resetAllMocks()
})

describe("cached", () => {
  it("returns a hit without loading again", async () => {
    redis.get.mockResolvedValue({ n: 1 })
    const load = vi.fn()

    expect(await cached("key", 60, load)).toEqual({ n: 1 })
    expect(load).not.toHaveBeenCalled()
    expect(redis.setex).not.toHaveBeenCalled()
  })

  it("loads and stores the value unserialised on a miss", async () => {
    redis.get.mockResolvedValue(null)

    expect(await cached("key", 60, async () => ({ n: 2 }))).toEqual({ n: 2 })
    // Upstash serialises itself; stringifying here once broke every read.
    expect(redis.setex).toHaveBeenCalledWith("key", 60, { n: 2 })
  })
})
