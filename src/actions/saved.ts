"use server"

import { revalidatePath } from "next/cache"
import { and, eq, lte } from "drizzle-orm"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { savedVideos } from "@/db/schema"
import { savedCutoff } from "@/lib/saved"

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

export async function restoreVideo(videoId: string) {
  const userId = await requireAuth()

  await db
    .update(savedVideos)
    .set({ savedAt: new Date() })
    .where(and(eq(savedVideos.userId, userId), eq(savedVideos.videoId, videoId)))

  revalidatePath("/saved")
}

export async function unsaveVideo(videoId: string) {
  const userId = await requireAuth()

  await db
    .delete(savedVideos)
    .where(and(eq(savedVideos.userId, userId), eq(savedVideos.videoId, videoId)))

  revalidatePath("/saved")
}
