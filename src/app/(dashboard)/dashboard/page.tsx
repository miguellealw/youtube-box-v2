import Link from "next/link"
import { auth } from "@/auth"
import { db } from "@/db"
import {
  categories,
  categoryChannels,
  categorySectionItems,
  categorySections,
  watchProgress,
} from "@/db/schema"
import { desc, eq } from "drizzle-orm"
import { lookUpThumbnails } from "@/lib/channel-thumbnails"
import { ContinueWatching } from "@/components/continue-watching"
import { DashboardCategoryGrid } from "@/components/dashboard-category-grid"
import { buttonVariants } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default async function DashboardPage() {
  const session = await auth()
  const userId = session!.user!.id!

  const [userCategories, allChannels, inProgress, sections, sectionItems] =
    await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.userId, userId))
        .orderBy(categories.pinnedPosition, categories.name),
      db
        .select()
        .from(categoryChannels)
        .where(eq(categoryChannels.userId, userId)),
      db
        .select()
        .from(watchProgress)
        .where(eq(watchProgress.userId, userId))
        .orderBy(desc(watchProgress.updatedAt))
        .limit(12),
      db
        .select({ id: categorySections.id, name: categorySections.name })
        .from(categorySections)
        .where(eq(categorySections.userId, userId))
        .orderBy(categorySections.position, categorySections.createdAt),
      db
        .select({
          categoryId: categorySectionItems.categoryId,
          sectionId: categorySectionItems.sectionId,
        })
        .from(categorySectionItems)
        .innerJoin(
          categorySections,
          eq(categorySections.id, categorySectionItems.sectionId),
        )
        .where(eq(categorySections.userId, userId)),
    ])

  const sectionByCategory = new Map(
    sectionItems.map((i) => [i.categoryId, i.sectionId]),
  )

  const channelsByCategory = allChannels.reduce<
    Record<string, typeof allChannels>
  >((acc, ch) => {
    ;(acc[ch.categoryId] ??= []).push(ch)
    return acc
  }, {})

  const thumbnails: Record<string, string> = {}
  for (const ch of allChannels) {
    if (ch.channelThumbnail) thumbnails[ch.channelId] = ch.channelThumbnail
  }
  Object.assign(
    thumbnails,
    await lookUpThumbnails(
      userId,
      inProgress.map((row) => row.channelId).filter((id) => !thumbnails[id]),
    ),
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Dashboard
          </h1>
          <p className="hidden md:block text-muted-foreground text-sm mt-1.5 max-w-prose">
            Your subscription categories at a glance.
          </p>
        </div>
        <Link href="/categories/new" className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          New Category
        </Link>
      </div>

      <ContinueWatching
        items={inProgress.map((row) => ({
          video: {
            videoId: row.videoId,
            title: row.title,
            thumbnail: row.thumbnail,
            channelId: row.channelId,
            channelName: row.channelName,
            publishedAt: row.publishedAt,
            durationSeconds: row.durationSeconds,
          },
          updatedAt: row.updatedAt.getTime(),
          channelThumbnail: thumbnails[row.channelId],
        }))}
      />

      {userCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-card/40 p-10 md:p-12 text-center text-muted-foreground space-y-3">
          <p className="text-base">No categories yet.</p>
          <p className="text-sm">
            Create a category, then add channels from your{" "}
            <Link
              href="/subscriptions"
              className="underline hover:text-foreground"
            >
              subscriptions
            </Link>
            .
          </p>
          <Link
            href="/categories/new"
            className={buttonVariants({ variant: "outline" })}
          >
            Create category
          </Link>
        </div>
      ) : (
        <DashboardCategoryGrid
          sections={sections}
          items={userCategories.map((cat) => ({
            category: cat,
            sectionId: sectionByCategory.get(cat.id) ?? null,
            channels: channelsByCategory[cat.id] ?? [],
          }))}
        />
      )}
    </div>
  )
}
