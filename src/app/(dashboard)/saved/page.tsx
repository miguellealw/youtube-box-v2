import Link from "next/link"
import { and, asc, desc, eq, gt, inArray, isNull, lte } from "drizzle-orm"
import { auth } from "@/auth"
import { db } from "@/db"
import {
  categories,
  categoryChannels,
  savedVideos,
  watchedVideos,
} from "@/db/schema"
import { PullToRefresh } from "@/components/pull-to-refresh"
import {
  SavedList,
  type SavedItem,
  type SavedTab,
} from "@/components/saved-list"
import { SavedSortMenu } from "@/components/saved-sort-menu"
import { buttonVariants } from "@/components/ui/button"
import { lookUpThumbnails } from "@/lib/channel-thumbnails"
import { daysLeft, SAVED_TTL_DAYS, savedCutoff } from "@/lib/saved"
import { getShowArchived } from "@/lib/settings"
import { getAccessToken, ReauthRequiredError } from "@/lib/tokens"
import { cn } from "@/lib/utils"
import { fetchVideosByIds, type Video } from "@/lib/youtube"

const WATCHED_PAGE_SIZE = 48

const TABS: { id: SavedTab; label: string; description: string }[] = [
  {
    id: "saved",
    label: "Saved",
    description: `Videos are archived ${SAVED_TTL_DAYS} days after you save them.`,
  },
  {
    id: "archived",
    label: "Archived",
    description: "Saved videos that expired before you watched them.",
  },
  {
    id: "watched",
    label: "Watched",
    description: "Videos you’ve marked as watched, newest first.",
  },
]

/** Saved (unexpired) or archived (expired) videos that haven't been watched. */
async function unwatchedSaved(userId: string, tab: "saved" | "archived") {
  const rows = await db
    .select({ saved: savedVideos })
    .from(savedVideos)
    .leftJoin(
      watchedVideos,
      and(
        eq(watchedVideos.userId, savedVideos.userId),
        eq(watchedVideos.videoId, savedVideos.videoId),
      ),
    )
    .where(
      and(
        eq(savedVideos.userId, userId),
        isNull(watchedVideos.videoId),
        (tab === "saved" ? gt : lte)(savedVideos.savedAt, savedCutoff()),
      ),
    )
    // Expiring soonest first; most recently expired first.
    .orderBy(
      tab === "saved" ? asc(savedVideos.savedAt) : desc(savedVideos.savedAt),
    )

  return rows.map(({ saved }) => ({
    video: {
      videoId: saved.videoId,
      title: saved.title,
      thumbnail: saved.thumbnail,
      channelId: saved.channelId,
      channelName: saved.channelName,
      publishedAt: saved.publishedAt,
      durationSeconds: saved.durationSeconds ?? undefined,
      isShort: saved.isShort,
    } satisfies Video,
    daysLeft: tab === "saved" ? daysLeft(saved.savedAt) : undefined,
  }))
}

/** Only IDs are stored for watched videos, so their details come from YouTube. */
async function watched(userId: string, page: number) {
  const rows = await db
    .select({ videoId: watchedVideos.videoId })
    .from(watchedVideos)
    .where(eq(watchedVideos.userId, userId))
    .orderBy(desc(watchedVideos.watchedAt), watchedVideos.videoId)
    .limit(WATCHED_PAGE_SIZE + 1)
    .offset((page - 1) * WATCHED_PAGE_SIZE)

  const ids = rows.slice(0, WATCHED_PAGE_SIZE).map((r) => r.videoId)
  const videos = ids.length
    ? await fetchVideosByIds(await getAccessToken(userId), ids)
    : []

  return {
    items: videos.map((video) => ({ video, daysLeft: undefined })),
    hasMore: rows.length > WATCHED_PAGE_SIZE,
    unavailable: ids.length - videos.length,
  }
}

async function withChannelDetails(
  userId: string,
  items: Omit<SavedItem, "categories" | "channelThumbnail">[],
): Promise<SavedItem[]> {
  const memberships = items.length
    ? await db
        .select({
          channelId: categoryChannels.channelId,
          channelThumbnail: categoryChannels.channelThumbnail,
          id: categories.id,
          name: categories.name,
          emoji: categories.emoji,
        })
        .from(categoryChannels)
        .innerJoin(categories, eq(categories.id, categoryChannels.categoryId))
        .where(
          and(
            eq(categories.userId, userId),
            inArray(
              categoryChannels.channelId,
              items.map((i) => i.video.channelId),
            ),
          ),
        )
        .orderBy(categories.name)
    : []

  const stored: Record<string, string> = {}
  for (const m of memberships) {
    if (m.channelThumbnail) stored[m.channelId] = m.channelThumbnail
  }
  const fetched = await lookUpThumbnails(
    userId,
    items.map((i) => i.video.channelId).filter((id) => !stored[id]),
  )

  return items.map((item) => ({
    ...item,
    channelThumbnail:
      stored[item.video.channelId] ?? fetched[item.video.channelId],
    categories: memberships.filter((m) => m.channelId === item.video.channelId),
  }))
}

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>
}) {
  const session = await auth()
  const userId = session!.user!.id!

  const params = await searchParams
  const showArchived = await getShowArchived(userId)
  const tabs = TABS.filter((t) => t.id !== "archived" || showArchived)
  const active = tabs.find((t) => t.id === params.tab) ?? tabs[0]
  const page = Math.max(1, Math.floor(Number(params.page)) || 1)

  let items: SavedItem[] = []
  let hasMore = false
  let unavailable = 0
  let error: string | null = null

  if (active.id === "watched") {
    try {
      const result = await watched(userId, page)
      items = await withChannelDetails(userId, result.items)
      hasMore = result.hasMore
      unavailable = result.unavailable
    } catch (err) {
      if (err instanceof ReauthRequiredError) {
        error = "Your Google session expired. Sign in again from Settings."
      } else {
        console.error("watched videos error:", err)
        error = "Couldn’t load your watched videos. Please try again."
      }
    }
  } else {
    items = await withChannelDetails(
      userId,
      await unwatchedSaved(userId, active.id),
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <PullToRefresh />
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
          Saved for later
        </h1>
        <p className="text-muted-foreground text-sm mt-1.5 max-w-prose">
          {active.description}
        </p>
      </div>

      <nav className="flex gap-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.id === "saved" ? "/saved" : `/saved?tab=${t.id}`}
            aria-current={t.id === active.id ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              t.id === active.id
                ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/25"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
        {active.id === "saved" && items.length > 1 && <SavedSortMenu />}
      </nav>

      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <>
          <SavedList
            key={`${active.id}-${page}`}
            tab={active.id}
            items={items}
          />
          {unavailable > 0 && (
            <p className="text-xs text-muted-foreground">
              {unavailable} {unavailable === 1 ? "video is" : "videos are"} no
              longer available on YouTube.
            </p>
          )}
          {active.id === "watched" && (page > 1 || hasMore) && (
            <div className="flex justify-between">
              {page > 1 ? (
                <Link
                  href={`/saved?tab=watched&page=${page - 1}`}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Newer
                </Link>
              ) : (
                <span />
              )}
              {hasMore && (
                <Link
                  href={`/saved?tab=watched&page=${page + 1}`}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Older
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
