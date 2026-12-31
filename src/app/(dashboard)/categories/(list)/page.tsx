import Link from "next/link"
import { auth } from "@/auth"
import { db } from "@/db"
import {
  categories,
  categoryChannels,
  categorySectionItems,
  categorySections,
} from "@/db/schema"
import { eq } from "drizzle-orm"
import { buttonVariants } from "@/components/ui/button"
import { AddMenu } from "@/components/add-menu"
import { CategoriesList } from "@/components/categories-list"
import { ChevronLeft } from "lucide-react"

export default async function CategoriesPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const sections = await db
    .select({ id: categorySections.id, name: categorySections.name })
    .from(categorySections)
    .where(eq(categorySections.userId, userId))
    .orderBy(categorySections.position, categorySections.createdAt)

  const rows = await db
    .select({ category: categories, sectionId: categorySectionItems.sectionId })
    .from(categories)
    .leftJoin(
      categorySectionItems,
      eq(categorySectionItems.categoryId, categories.id),
    )
    .where(eq(categories.userId, userId))
    .orderBy(categories.createdAt)

  const channelCounts = await db
    .select({ categoryId: categoryChannels.categoryId })
    .from(categoryChannels)
    .where(eq(categoryChannels.userId, userId))

  const countMap = channelCounts.reduce<Record<string, number>>((acc, r) => {
    acc[r.categoryId] = (acc[r.categoryId] ?? 0) + 1
    return acc
  }, {})

  const items = rows.map(({ category, sectionId }) => ({
    sectionId,
    id: category.id,
    name: category.name,
    emoji: category.emoji,
    description: category.description,
    channelCount: countMap[category.id] ?? 0,
  }))

  return (
    <div className="space-y-6 max-w-3xl w-full">
      <Link
        href="/settings"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Back to settings
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Organize your subscriptions into custom categories.
          </p>
        </div>
        <AddMenu sections={sections} categories={items} />
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          <p className="mb-3">No categories yet.</p>
          <Link
            href="/categories/new"
            className={buttonVariants({ variant: "outline" })}
          >
            Create your first category
          </Link>
        </div>
      ) : (
        <CategoriesList items={items} sections={sections} />
      )}
    </div>
  )
}
