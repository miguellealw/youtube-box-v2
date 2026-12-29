export const SAVED_TTL_DAYS = 14

const DAY_MS = 24 * 60 * 60 * 1000

/** Videos saved at or before this moment have expired. */
export function savedCutoff() {
  return new Date(Date.now() - SAVED_TTL_DAYS * DAY_MS)
}

/** Rounded up, so a freshly saved video reads 14 and one on its last day reads 1. */
export function daysLeft(savedAt: Date) {
  return Math.ceil((savedAt.getTime() - savedCutoff().getTime()) / DAY_MS)
}

/** Accepts the usual YouTube link shapes, with or without the scheme. */
export function parseVideoId(input: string) {
  const text = input.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^(www|m|music)\./, "")
  let id: string | null | undefined
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1]
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : /^\/(?:shorts|live|embed)\/([^/]+)/.exec(url.pathname)?.[1]
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null
}
