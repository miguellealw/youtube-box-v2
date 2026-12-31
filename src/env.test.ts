import { describe, expect, it } from "vitest"
import { validateEnv } from "./env"

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "secret",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "token",
  NEXTAUTH_SECRET: "auth-secret",
}

describe("validateEnv", () => {
  it("accepts a complete environment", () => {
    expect(() => validateEnv(valid)).not.toThrow()
  })

  it("accepts AUTH_SECRET in place of NEXTAUTH_SECRET", () => {
    const env = { ...valid, NEXTAUTH_SECRET: undefined, AUTH_SECRET: "s" }
    expect(() => validateEnv(env)).not.toThrow()
  })

  it("names every problem at once", () => {
    let message = ""
    try {
      validateEnv({ DATABASE_URL: "mysql://nope", GOOGLE_CLIENT_ID: "" })
    } catch (err) {
      message = (err as Error).message
    }
    expect(message).toContain("DATABASE_URL must start with")
    expect(message).toContain("GOOGLE_CLIENT_ID is empty")
    expect(message).toContain("GOOGLE_CLIENT_SECRET is missing")
    expect(message).toContain("UPSTASH_REDIS_REST_TOKEN is missing")
    expect(message).toContain("NEXTAUTH_SECRET is missing")
  })
})
