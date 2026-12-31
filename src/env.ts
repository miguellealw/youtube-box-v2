import { z } from "zod"

const required = z.string({ error: "is missing" }).min(1, "is empty")

const envSchema = z
  .object({
    DATABASE_URL: required.regex(
      /^postgres(ql)?:\/\//,
      "must start with postgres:// or postgresql://",
    ),
    GOOGLE_CLIENT_ID: required,
    GOOGLE_CLIENT_SECRET: required,
    UPSTASH_REDIS_REST_URL: required.regex(
      /^https:\/\//,
      "must start with https://",
    ),
    UPSTASH_REDIS_REST_TOKEN: required,
    // Auth.js accepts either name.
    AUTH_SECRET: z.string().optional(),
    NEXTAUTH_SECRET: z.string().optional(),
  })
  .refine((env) => env.AUTH_SECRET || env.NEXTAUTH_SECRET, {
    path: ["NEXTAUTH_SECRET"],
    message: "is missing (AUTH_SECRET also works)",
    // Report it alongside the other problems rather than after they're fixed.
    when: () => true,
  })

/** Throws one error naming every missing or malformed variable. Values are never included. */
export function validateEnv(env: Record<string, string | undefined>) {
  const result = envSchema.safeParse(env)
  if (result.success) return

  const problems = result.error.issues.map(
    (issue) => `  ${issue.path.join(".")} ${issue.message}`,
  )
  throw new Error(
    `Invalid environment variables:\n${problems.join("\n")}\nSee .env.example.`,
  )
}
