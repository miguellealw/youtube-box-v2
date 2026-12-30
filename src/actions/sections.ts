"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { categories, categorySectionItems, categorySections } from "@/db/schema"
import { and, eq, inArray, sql } from "drizzle-orm"

const sectionSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name is too long"),
  categoryIds: z.array(z.string()).max(500),
})

async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  return session.user.id
}

/** Creates the section when `id` is omitted, and sets exactly which categories it holds. */
export async function saveSection(input: z.input<typeof sectionSchema>) {
  const userId = await requireAuth()
  const { id, name, categoryIds } = sectionSchema.parse(input)

  await db.transaction(async (tx) => {
    const [section] = id
      ? await tx
          .update(categorySections)
          .set({ name })
          .where(
            and(
              eq(categorySections.id, id),
              eq(categorySections.userId, userId),
            ),
          )
          .returning()
      : await tx
          .insert(categorySections)
          .values({
            userId,
            name,
            // New sections go last.
            position: sql`(select coalesce(max(${categorySections.position}), 0) + 1 from ${categorySections} where ${categorySections.userId} = ${userId})`,
          })
          .returning()
    if (!section) throw new Error("Section not found")

    await tx
      .delete(categorySectionItems)
      .where(eq(categorySectionItems.sectionId, section.id))
    if (categoryIds.length === 0) return

    const owned = await tx
      .select({ categoryId: categories.id })
      .from(categories)
      .where(
        and(eq(categories.userId, userId), inArray(categories.id, categoryIds)),
      )
    if (owned.length === 0) return

    // Moves categories that are currently in another section.
    await tx.delete(categorySectionItems).where(
      inArray(
        categorySectionItems.categoryId,
        owned.map((c) => c.categoryId),
      ),
    )
    await tx
      .insert(categorySectionItems)
      .values(
        owned.map(({ categoryId }) => ({ categoryId, sectionId: section.id })),
      )
  })

  revalidatePath("/", "layout")
}

export async function deleteSection(sectionId: string) {
  const userId = await requireAuth()

  await db
    .delete(categorySections)
    .where(
      and(
        eq(categorySections.id, sectionId),
        eq(categorySections.userId, userId),
      ),
    )

  revalidatePath("/", "layout")
}

export async function moveSection(sectionId: string, offset: -1 | 1) {
  const userId = await requireAuth()
  const step = z.union([z.literal(-1), z.literal(1)]).parse(offset)

  await db.transaction(async (tx) => {
    const ids = (
      await tx
        .select({ id: categorySections.id })
        .from(categorySections)
        .where(eq(categorySections.userId, userId))
        .orderBy(categorySections.position, categorySections.createdAt)
    ).map((s) => s.id)

    const from = ids.indexOf(sectionId)
    const to = from + step
    if (from < 0 || to < 0 || to >= ids.length) return
    ;[ids[from], ids[to]] = [ids[to], ids[from]]

    for (const [index, id] of ids.entries()) {
      await tx
        .update(categorySections)
        .set({ position: index + 1 })
        .where(eq(categorySections.id, id))
    }
  })

  revalidatePath("/", "layout")
}
