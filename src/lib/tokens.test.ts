import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getAccessToken, ReauthRequiredError } from "./tokens"

const db = vi.hoisted(() => ({
  account: undefined as Record<string, unknown> | undefined,
  update: vi.fn(),
}))

vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => (db.account ? [db.account] : []),
        }),
      }),
    }),
    update: () => ({
      set: (values: unknown) => ({ where: async () => db.update(values) }),
    }),
  },
}))

const nowSeconds = () => Math.floor(Date.now() / 1000)
const fetchMock = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal("fetch", fetchMock)
  db.account = {
    access_token: "old",
    refresh_token: "refresh",
    expires_at: nowSeconds() + 3600,
  }
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe("getAccessToken", () => {
  it("reuses a token that is still valid", async () => {
    expect(await getAccessToken("user")).toBe("old")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("refreshes a token within a minute of expiring and saves it", async () => {
    db.account!.expires_at = nowSeconds() + 30
    fetchMock.mockResolvedValue(
      Response.json({ access_token: "new", expires_in: 3600 }),
    )

    expect(await getAccessToken("user")).toBe("new")
    expect(db.update).toHaveBeenCalledWith({
      access_token: "new",
      expires_at: expect.any(Number),
    })
  })

  it("asks for sign-in when there is no refresh token", async () => {
    db.account = { access_token: "old", expires_at: nowSeconds() - 1 }

    await expect(getAccessToken("user")).rejects.toThrow(ReauthRequiredError)
  })

  it("asks for sign-in when Google rejects the refresh token", async () => {
    db.account!.expires_at = nowSeconds() - 1
    fetchMock.mockResolvedValue(
      new Response('{"error":"invalid_grant"}', { status: 400 }),
    )

    await expect(getAccessToken("user")).rejects.toThrow(ReauthRequiredError)
  })

  it("treats other refresh failures as temporary", async () => {
    db.account!.expires_at = nowSeconds() - 1
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }))

    const error = await getAccessToken("user").catch((e: unknown) => e)

    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(ReauthRequiredError)
  })
})
