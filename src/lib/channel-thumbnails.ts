import { cached, CACHE_KEYS, CACHE_TTL } from "@/lib/cache"
import { getAccessToken } from "@/lib/tokens"
import { fetchChannelThumbnails } from "@/lib/youtube"

/** For channels in no category, whose avatar isn't stored. */
export async function lookUpThumbnails(
  userId: string,
  channelIds: string[],
): Promise<Record<string, string>> {
  if (!channelIds.length) return {}
  const ids = [...new Set(channelIds)].sort()
  try {
    return await cached(
      CACHE_KEYS.channelThumbnails(ids),
      CACHE_TTL.channelThumbnails,
      async () => fetchChannelThumbnails(await getAccessToken(userId), ids),
    )
  } catch (err) {
    // The page is still usable without avatars.
    console.error("channel thumbnails error:", err)
    return {}
  }
}
