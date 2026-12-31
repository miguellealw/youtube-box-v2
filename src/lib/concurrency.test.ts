import { describe, expect, it } from "vitest"
import { allSettledLimited } from "./concurrency"

describe("allSettledLimited", () => {
  it("never runs more than the limit and keeps task order", async () => {
    let running = 0
    let peak = 0
    const tasks = [30, 5, 20, 1, 10].map((ms) => async () => {
      peak = Math.max(peak, ++running)
      await new Promise((resolve) => setTimeout(resolve, ms))
      running--
      return ms
    })

    const results = await allSettledLimited(tasks, 2)

    expect(peak).toBe(2)
    expect(results.map((r) => r.status === "fulfilled" && r.value)).toEqual([
      30, 5, 20, 1, 10,
    ])
  })

  it("reports a failed task without stopping the others", async () => {
    const error = new Error("boom")
    const results = await allSettledLimited(
      [() => Promise.reject(error), () => Promise.resolve("ok")],
      1,
    )

    expect(results).toEqual([
      { status: "rejected", reason: error },
      { status: "fulfilled", value: "ok" },
    ])
  })
})
