"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { db } from "@/db"
import { categories, categoryChannels } from "@/db/schema"
import { eq, and } from "drizzle-orm"
import { z } from "zod"
import { invalidate, CACHE_KEYS } from "@/lib/cache"

const removedChannelSchema = z.object({
  channelId: z.string().min(1).max(100),
  channelName: z.string().max(200),
  channelThumbnail: z
    .union([z.url({ protocol: /^https$/ }), z.literal("")])
    .nullable(),
  subscriberCount: z.string().max(40).nullable(),
  addedAt: z.date(),
})

async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  return session.user.id
}

async function refreshCategory(categoryId: string) {
  await invalidate(CACHE_KEYS.feed(categoryId))
  revalidatePath("/categories")
  revalidatePath("/dashboard")
  revalidatePath("/subscriptions")
}

async function verifyCategory(categoryId: string, userId: string) {
  const [cat] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1)
  if (!cat) throw new Error("Category not found")
  return cat
}

export async function assignChannel(
  categoryId: string,
  channelMeta: {
    channelId: string
    channelName: string
    channelThumbnail: string
    subscriberCount: string
  },
) {
  const userId = await requireAuth()
  await verifyCategory(categoryId, userId)

  await db
    .insert(categoryChannels)
    .values({
      categoryId,
      userId,
      channelId: channelMeta.channelId,
      channelName: channelMeta.channelName,
      channelThumbnail: channelMeta.channelThumbnail,
      subscriberCount: channelMeta.subscriberCount,
    })
    .onConflictDoNothing()

  await refreshCategory(categoryId)

  return { success: true }
}

export async function removeChannel(channelId: string, categoryId: string) {
  const userId = await requireAuth()
  await verifyCategory(categoryId, userId)

  const [removed] = await db
    .delete(categoryChannels)
    .where(
      and(
        eq(categoryChannels.channelId, channelId),
        eq(categoryChannels.categoryId, categoryId),
      ),
    )
    .returning()

  await refreshCategory(categoryId)

  return { success: true, removed: removed ?? null }
}

/** Puts back a channel returned by `removeChannel`, unless it has been added again since. */
export async function restoreChannel(
  categoryId: string,
  channel: z.input<typeof removedChannelSchema>,
) {
  const userId = await requireAuth()
  await verifyCategory(categoryId, userId)
  const data = removedChannelSchema.parse(channel)

  // No unique constraint covers (categoryId, channelId), so look before inserting.
  const [existing] = await db
    .select({ id: categoryChannels.id })
    .from(categoryChannels)
    .where(
      and(
        eq(categoryChannels.channelId, data.channelId),
        eq(categoryChannels.categoryId, categoryId),
      ),
    )
    .limit(1)
  if (!existing)
    await db.insert(categoryChannels).values({ ...data, categoryId, userId })

  await refreshCategory(categoryId)
}
