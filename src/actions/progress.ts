"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { watchProgress } from "@/db/schema"
import { MIN_RESUME_SECONDS, WATCHED_RATIO } from "@/lib/progress"

const videoIdSchema = z.string().regex(/^[\w-]{1,20}$/)

const progressSchema = z.object({
  videoId: videoIdSchema,
  title: z.string().max(500),
  thumbnail: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  channelId: z.string().min(1).max(100),
  channelName: z.string().max(200),
  publishedAt: z.string().max(40),
  positionSeconds: z.number().int().nonnegative().max(1_000_000),
  durationSeconds: z.number().int().positive().max(1_000_000),
})

async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  return session.user.id
}

function ownRow(userId: string, videoId: string) {
  return and(eq(watchProgress.userId, userId), eq(watchProgress.videoId, videoId))
}

export async function getProgress(videoId: string) {
  const userId = await requireAuth()

  const [row] = await db
    .select({ positionSeconds: watchProgress.positionSeconds })
    .from(watchProgress)
    .where(ownRow(userId, videoIdSchema.parse(videoId)))

  return row?.positionSeconds ?? 0
}

/** `refresh` is off for saves made during playback, so the page behind doesn't re-render. */
export async function saveProgress(input: z.input<typeof progressSchema>, refresh: boolean) {
  const userId = await requireAuth()
  const data = progressSchema.parse(input)

  if (data.positionSeconds < MIN_RESUME_SECONDS) return

  if (data.positionSeconds / data.durationSeconds >= WATCHED_RATIO) {
    await db.delete(watchProgress).where(ownRow(userId, data.videoId))
  } else {
    await db
      .insert(watchProgress)
      .values({ ...data, userId })
      .onConflictDoUpdate({
        target: [watchProgress.userId, watchProgress.videoId],
        set: {
          positionSeconds: data.positionSeconds,
          durationSeconds: data.durationSeconds,
          updatedAt: new Date(),
        },
      })
  }

  if (refresh) revalidatePath("/dashboard")
}

export async function clearProgress(videoId: string) {
  const userId = await requireAuth()

  await db.delete(watchProgress).where(ownRow(userId, videoIdSchema.parse(videoId)))

  revalidatePath("/dashboard")
}
