"use client"

import { useDeferredValue, useMemo, useState, ViewTransition } from "react"
import { EyeOff, Eye } from "lucide-react"
import { AnimatedItem } from "@/components/animated-item"
import { FeedSections } from "@/components/feed-sections"
import { ReauthNotice } from "@/components/reauth-notice"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useCategoryFeed } from "@/hooks/use-category-feed"
import { useHideWatched } from "@/hooks/use-hide-watched"
import { useSaved } from "@/hooks/use-saved"
import { useWatched } from "@/hooks/use-watched"
import type { Video } from "@/lib/youtube"

export function VideoSkeleton() {
  return (
    <div className="rounded-lg border overflow-hidden">
      <Skeleton className="aspect-video w-full" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  )
}

export function CategoryFeed({
  categoryId,
  refreshKey = 0,
  activeChannelIds = null,
  channelThumbnails,
}: {
  categoryId: string
  refreshKey?: number
  /** When non-null, only videos from these channels are shown */
  activeChannelIds?: string[] | null
  /** Channel avatar URLs keyed by channel ID */
  channelThumbnails?: Map<string, string | null>
}) {
  const { watchedSet, setWatchedSet, pendingIds, toggleWatched, markWatched } =
    useWatched()
  const { savedSet, setSavedSet, toggleSaved } = useSaved()
  const [hideWatched, setHideWatched] = useHideWatched()
  const [playing, setPlaying] = useState<Video | null>(null)
  const { videos, popular, loading, error } = useCategoryFeed(
    categoryId,
    refreshKey,
    setWatchedSet,
    setSavedSet,
  )

  // Everything that decides which cards are listed is deferred together, so that
  // filtering animates and a freshly loaded feed never shows a half-applied filter.
  const listing = useDeferredValue(
    useMemo(
      () => ({
        loading,
        videos,
        popular,
        watchedSet,
        hideWatched,
        activeChannelIds,
      }),
      [loading, videos, popular, watchedSet, hideWatched, activeChannelIds],
    ),
  )

  const { shorts, longForm } = useMemo(
    () => ({
      shorts: listing.videos.filter((v) => v.isShort),
      longForm: listing.videos.filter((v) => !v.isShort),
    }),
    [listing.videos],
  )

  const { visiblePopular, visibleShorts, visibleLongForm } = useMemo(() => {
    const channelSet = listing.activeChannelIds?.length
      ? new Set(listing.activeChannelIds)
      : null
    const visible = (list: Video[]) =>
      list.filter(
        (v) =>
          (!channelSet || channelSet.has(v.channelId)) &&
          !(listing.hideWatched && listing.watchedSet.has(v.videoId)),
      )
    return {
      visiblePopular: visible(listing.popular),
      visibleShorts: visible(shorts),
      visibleLongForm: visible(longForm),
    }
  }, [listing, shorts, longForm])

  const watchedCount = useMemo(
    () =>
      new Set(
        [...videos, ...popular]
          .map((v) => v.videoId)
          .filter((id) => watchedSet.has(id)),
      ).size,
    [videos, popular, watchedSet],
  )

  if (error) {
    if (error === "reauth_required") return <ReauthNotice />
    return <p className="text-sm text-destructive">{error}</p>
  }

  if (listing.loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <VideoSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (listing.videos.length === 0 && listing.popular.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground animate-in fade-in-0 duration-300">
        <p>No videos yet.</p>
        <p className="text-sm mt-1">
          Add channels to this category to see their latest videos.
        </p>
      </div>
    )
  }

  const hasNoVisibleVideos =
    visiblePopular.length === 0 &&
    visibleShorts.length === 0 &&
    visibleLongForm.length === 0

  const cardProps = (video: Video) => ({
    video,
    channelThumbnail: channelThumbnails?.get(video.channelId),
    isWatched: watchedSet.has(video.videoId),
    isPending: pendingIds.has(video.videoId),
    onToggleWatched: () => toggleWatched(video.videoId),
    onPlay: () => setPlaying(video),
    isSaved: savedSet.has(video.videoId),
    // Upcoming videos could expire from the list before they air.
    onToggleSaved:
      video.liveStatus === "upcoming" ? undefined : () => toggleSaved(video),
  })

  return (
    // The outermost boundary keeps the cards from also scaling in; this only fades, once.
    <ViewTransition default="none">
      <div className="space-y-4 animate-in fade-in-0 duration-300">
        {watchedCount > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideWatched(!hideWatched)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                hideWatched
                  ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/25"
                  : "border-dashed text-muted-foreground hover:border-foreground/50 hover:text-foreground",
              )}
            >
              {hideWatched ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Show watched ({watchedCount})
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide watched ({watchedCount})
                </>
              )}
            </button>
          </div>
        )}

        {hasNoVisibleVideos && (
          <AnimatedItem>
            <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
              {listing.hideWatched ? (
                <>
                  <p>All videos are watched.</p>
                  <p className="text-sm mt-1">
                    <button
                      type="button"
                      onClick={() => setHideWatched(false)}
                      className="underline underline-offset-2 hover:text-foreground transition-colors"
                    >
                      Show watched videos
                    </button>{" "}
                    or add more channels.
                  </p>
                </>
              ) : (
                <>
                  <p>No videos from the selected channels.</p>
                  <p className="text-sm mt-1">
                    Choose another channel or click again to include more.
                  </p>
                </>
              )}
            </div>
          </AnimatedItem>
        )}
        {/* Stays mounted so cards can animate out when a filter hides them all. */}
        <div className={cn("space-y-6", hasNoVisibleVideos && "hidden")}>
          <FeedSections
            popular={visiblePopular}
            shorts={visibleShorts}
            longForm={visibleLongForm}
            cardProps={cardProps}
          />
        </div>

        <VideoPlayerDialog
          video={playing}
          onClose={() => setPlaying(null)}
          onWatched={markWatched}
        />
      </div>
    </ViewTransition>
  )
}
