"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { categories, type Category } from "@/db/schema"
import { eq, and, isNotNull, sql } from "drizzle-orm"
import { getEmojiForCategory } from "@/lib/emoji"

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name is too long"),
  description: z.string().max(200, "Description is too long").optional(),
  emoji: z.string().max(10).optional(),
})

const quickCreateSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name is too long"),
  emoji: z.string().max(10).optional(),
})

async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  return session.user.id
}

export async function createCategory(_prevState: unknown, formData: FormData) {
  const userId = await requireAuth()

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    emoji: formData.get("emoji") || undefined,
  })

  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message }
  }

  try {
    await db.insert(categories).values({
      userId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      emoji: parsed.data.emoji ?? getEmojiForCategory(parsed.data.name),
    })
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("unique")) {
      return {
        success: false as const,
        error: "A category with that name already exists",
      }
    }
    return { success: false as const, error: "Failed to create category" }
  }

  revalidatePath("/categories")
  revalidatePath("/dashboard")
  revalidatePath("/subscriptions")
  redirect("/categories")
}

export async function createCategoryQuick(input: {
  name: string
  emoji?: string
}): Promise<
  { success: true; category: Category } | { success: false; error: string }
> {
  const userId = await requireAuth()

  const parsed = quickCreateSchema.safeParse({
    name: input.name.trim(),
    emoji: input.emoji?.trim() || undefined,
  })

  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message }
  }

  try {
    const [category] = await db
      .insert(categories)
      .values({
        userId,
        name: parsed.data.name,
        description: null,
        emoji: parsed.data.emoji ?? getEmojiForCategory(parsed.data.name),
      })
      .returning()

    revalidatePath("/categories")
    revalidatePath("/dashboard")
    revalidatePath("/subscriptions")

    return { success: true as const, category }
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes("unique")) {
      return {
        success: false as const,
        error: "A category with that name already exists",
      }
    }
    return { success: false as const, error: "Failed to create category" }
  }
}

export async function updateCategory(
  categoryId: string,
  _prevState: unknown,
  formData: FormData,
) {
  const userId = await requireAuth()

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    emoji: formData.get("emoji") || undefined,
  })

  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0].message }
  }

  await db
    .update(categories)
    .set({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      emoji: parsed.data.emoji ?? null,
      updatedAt: new Date(),
    })
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))

  revalidatePath("/categories")
  revalidatePath(`/categories/${categoryId}`)
  revalidatePath("/dashboard")
  redirect(`/categories/${categoryId}`)
}

export async function deleteCategory(categoryId: string) {
  const userId = await requireAuth()

  await db
    .delete(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))

  revalidatePath("/categories")
  revalidatePath("/dashboard")
}

export async function setCategoryPinned(categoryId: string, pinned: boolean) {
  const userId = await requireAuth()

  await db
    .update(categories)
    .set({
      // New pins go last.
      pinnedPosition: pinned
        ? sql`(select coalesce(max(${categories.pinnedPosition}), 0) + 1 from ${categories} where ${categories.userId} = ${userId})`
        : null,
    })
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))

  revalidatePath("/", "layout")
}

export async function movePinnedCategory(categoryId: string, offset: -1 | 1) {
  const userId = await requireAuth()
  const step = z.union([z.literal(-1), z.literal(1)]).parse(offset)

  await db.transaction(async (tx) => {
    const ids = (
      await tx
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(
            eq(categories.userId, userId),
            isNotNull(categories.pinnedPosition),
          ),
        )
        .orderBy(categories.pinnedPosition, categories.name)
    ).map((c) => c.id)

    const from = ids.indexOf(categoryId)
    const to = from + step
    if (from < 0 || to < 0 || to >= ids.length) return
    ;[ids[from], ids[to]] = [ids[to], ids[from]]

    for (const [index, id] of ids.entries()) {
      await tx
        .update(categories)
        .set({ pinnedPosition: index + 1 })
        .where(eq(categories.id, id))
    }
  })

  revalidatePath("/", "layout")
}
