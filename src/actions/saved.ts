"use server"

import { revalidatePath } from "next/cache"
import { and, eq, lte } from "drizzle-orm"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { savedVideos, watchedVideos } from "@/db/schema"
import { parseVideoId, savedCutoff } from "@/lib/saved"
import { getAccessToken, ReauthRequiredError } from "@/lib/tokens"
import { fetchVideosByIds, type Video } from "@/lib/youtube"

const videoSchema = z.object({
  videoId: z.string().regex(/^[\w-]{1,20}$/),
  title: z.string().max(500),
  thumbnail: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  channelId: z.string().min(1).max(100),
  channelName: z.string().max(200),
  publishedAt: z.string().max(40),
  durationSeconds: z.number().int().nonnegative().optional(),
  isShort: z.boolean().optional(),
})

const removedSchema = videoSchema.extend({
  durationSeconds: z.number().int().nonnegative().nullable(),
  isShort: z.boolean(),
  savedAt: z.date(),
})

async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  return session.user.id
}

export async function saveVideo(video: z.input<typeof videoSchema>) {
  const userId = await requireAuth()
  const data = videoSchema.parse(video)

  // Saving an archived video restarts its countdown; a current one keeps it.
  await db
    .insert(savedVideos)
    .values({ ...data, userId })
    .onConflictDoUpdate({
      target: [savedVideos.userId, savedVideos.videoId],
      set: { savedAt: new Date() },
      setWhere: lte(savedVideos.savedAt, savedCutoff()),
    })

  revalidatePath("/saved")
}

type SaveByUrlResult =
  | { error: string }
  | {
      videoId: string
      title: string
      alreadySaved: boolean
      wasWatched: boolean
    }

/** Errors are returned, not thrown, so their messages reach the client in production. */
export async function saveVideoByUrl(input: string): Promise<SaveByUrlResult> {
  const userId = await requireAuth()
  const videoId = parseVideoId(z.string().max(2000).parse(input))
  if (!videoId) return { error: "That doesn’t look like a YouTube video link." }

  let video: Video | undefined
  try {
    ;[video] = await fetchVideosByIds(await getAccessToken(userId), [videoId])
  } catch (err) {
    if (err instanceof ReauthRequiredError) {
      return {
        error: "Your Google session expired. Sign in again from Settings.",
      }
    }
    console.error("save by link error:", err)
    return { error: "Couldn’t look up that video. Please try again." }
  }
  if (!video)
    return { error: "That video is private, deleted, or doesn’t exist." }

  const [existing] = await db
    .select({ savedAt: savedVideos.savedAt })
    .from(savedVideos)
    .where(
      and(eq(savedVideos.userId, userId), eq(savedVideos.videoId, videoId)),
    )

  // The Saved tab hides watched videos, so saving one has to clear that mark.
  const unwatched = await db
    .delete(watchedVideos)
    .where(
      and(eq(watchedVideos.userId, userId), eq(watchedVideos.videoId, videoId)),
    )
    .returning({ videoId: watchedVideos.videoId })

  await saveVideo(video)

  return {
    videoId,
    title: video.title,
    alreadySaved:
      !unwatched.length && !!existing && existing.savedAt > savedCutoff(),
    wasWatched: unwatched.length > 0,
  }
}

export async function restoreVideo(videoId: string) {
  const userId = await requireAuth()

  await db
    .update(savedVideos)
    .set({ savedAt: new Date() })
    .where(
      and(eq(savedVideos.userId, userId), eq(savedVideos.videoId, videoId)),
    )

  revalidatePath("/saved")
}

/** Returns the removed row, if there was one, so it can be passed to `undoUnsaveVideo`. */
export async function unsaveVideo(videoId: string) {
  const userId = await requireAuth()

  const [row] = await db
    .delete(savedVideos)
    .where(
      and(eq(savedVideos.userId, userId), eq(savedVideos.videoId, videoId)),
    )
    .returning()

  revalidatePath("/saved")
  return row ?? null
}

/** Keeps the original `savedAt`. A video saved again since the removal is left as it is. */
export async function undoUnsaveVideo(input: z.input<typeof removedSchema>) {
  const userId = await requireAuth()
  const data = removedSchema.parse(input)

  await db
    .insert(savedVideos)
    .values({ ...data, userId })
    .onConflictDoNothing()

  revalidatePath("/saved")
}
