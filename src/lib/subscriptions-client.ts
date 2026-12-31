import type { SubscriptionPage } from "@/lib/youtube"

/** Throws `Error("reauth_required")` when the Google session has expired. */
export async function loadSubscriptionPage(token?: string) {
  const url = token
    ? `/api/youtube/subscriptions?pageToken=${token}`
    : "/api/youtube/subscriptions"

  const res = await fetch(url)
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    if (res.status === 401 && body?.error === "reauth_required") {
      throw new Error("reauth_required")
    }
    throw new Error("Failed to load")
  }
  return res.json() as Promise<SubscriptionPage>
}
