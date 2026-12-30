import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/db"
import {
  categories,
  categoryChannels,
  watchedVideos,
  savedVideos,
} from "@/db/schema"
import { eq, and, inArray, gt } from "drizzle-orm"
import { getAccessToken, ReauthRequiredError } from "@/lib/tokens"
import { fetchUploadsPlaylistId, fetchRecentVideos } from "@/lib/youtube"
import { cached, CACHE_KEYS, CACHE_TTL } from "@/lib/cache"
import { allSettledLimited } from "@/lib/concurrency"
import { savedCutoff } from "@/lib/saved"
import type { Video } from "@/lib/youtube"

/** Total long-form videos returned after global sort by upload time. */
const MAX_FEED_VIDEOS = 50
/** Total Shorts returned for the horizontal row. */
const MAX_SHORTS_TOTAL = 20
/** Most-viewed videos from the last week. */
const MAX_POPULAR_VIDEOS = 12
const POPULAR_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

function publishedTimestamp(iso: string): number {
  const t = new Date(iso).getTime()
  return Number.isFinite(t) ? t : 0
}

function compareByUploadTime(a: Video, b: Video): number {
  const dt =
    publishedTimestamp(b.publishedAt) - publishedTimestamp(a.publishedAt)
  if (dt !== 0) return dt
  return a.videoId.localeCompare(b.videoId)
}

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const categoryId = request.nextUrl.searchParams.get("categoryId")
  if (!categoryId) {
    return NextResponse.json(
      { error: "categoryId is required" },
      { status: 400 },
    )
  }

  const userId = session.user.id

  // Verify category belongs to the user
  const [category] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1)

  if (!category) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 })
  }

  try {
    const { videos, popular } = await cached(
      CACHE_KEYS.feed(categoryId),
      CACHE_TTL.feed,
      async () => {
        const accessToken = await getAccessToken(userId)

        const channels = await db
          .select()
          .from(categoryChannels)
          .where(eq(categoryChannels.categoryId, categoryId))

        const allVideos: Video[] = []

        await allSettledLimited(
          channels.map((ch) => async () => {
            const uploadsId = await cached(
              CACHE_KEYS.uploadsPlaylist(ch.channelId),
              CACHE_TTL.uploadsPlaylist,
              () => fetchUploadsPlaylistId(accessToken, ch.channelId),
            )
            const videos = await fetchRecentVideos(accessToken, uploadsId)
            allVideos.push(...videos)
          }),
          5, // max concurrent channel fetches
        )

        const longForm = allVideos
          .filter((v) => !v.isShort)
          .sort(compareByUploadTime)
          .slice(0, MAX_FEED_VIDEOS)
        const shorts = allVideos
          .filter((v) => v.isShort)
          .sort(compareByUploadTime)
          .slice(0, MAX_SHORTS_TOTAL)
        const popularCutoff = Date.now() - POPULAR_WINDOW_MS
        const popular = allVideos
          .filter(
            (v) =>
              !v.isShort &&
              v.liveStatus !== "upcoming" &&
              publishedTimestamp(v.publishedAt) >= popularCutoff,
          )
          .sort(
            (a, b) =>
              (b.viewCount ?? 0) - (a.viewCount ?? 0) ||
              compareByUploadTime(a, b),
          )
          .slice(0, MAX_POPULAR_VIDEOS)
        return { videos: [...longForm, ...shorts], popular }
      },
    )

    const videoIds = [...new Set([...videos, ...popular].map((v) => v.videoId))]
    const watched = videoIds.length
      ? await db
          .select({ videoId: watchedVideos.videoId })
          .from(watchedVideos)
          .where(
            and(
              eq(watchedVideos.userId, userId),
              inArray(watchedVideos.videoId, videoIds),
            ),
          )
      : []

    const saved = videoIds.length
      ? await db
          .select({ videoId: savedVideos.videoId })
          .from(savedVideos)
          .where(
            and(
              eq(savedVideos.userId, userId),
              inArray(savedVideos.videoId, videoIds),
              gt(savedVideos.savedAt, savedCutoff()),
            ),
          )
      : []

    return NextResponse.json({
      videos,
      popular,
      watchedVideoIds: watched.map((w) => w.videoId),
      savedVideoIds: saved.map((s) => s.videoId),
    })
  } catch (err) {
    if (err instanceof ReauthRequiredError) {
      return NextResponse.json({ error: "reauth_required" }, { status: 401 })
    }
    console.error("feed route error:", err)
    return NextResponse.json({ error: "Failed to fetch feed" }, { status: 500 })
  }
}
