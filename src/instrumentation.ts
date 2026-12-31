import { validateEnv } from "@/env"

// Runs when the server starts, not during `next build`, so CI needs no secrets.
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") validateEnv(process.env)
}
