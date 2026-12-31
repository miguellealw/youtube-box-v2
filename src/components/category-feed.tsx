"use client"

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  ViewTransition,
} from "react"
import { EyeOff, Eye } from "lucide-react"
import { AnimatedItem } from "@/components/animated-item"
import { VideoCard, ShortCard } from "@/components/video-card"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { signOutAction } from "@/actions/auth"
import { saveVideo, unsaveVideo } from "@/actions/saved"
import { useHideWatched } from "@/hooks/use-hide-watched"
import { useWatched } from "@/hooks/use-watched"
import { toast } from "sonner"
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
  const [videos, setVideos] = useState<Video[]>([])
  const [popular, setPopular] = useState<Video[]>([])
  const { watchedSet, setWatchedSet, pendingIds, toggleWatched, markWatched } =
    useWatched()
  const [savedSet, setSavedSet] = useState<Set<string>>(new Set())
  const [hideWatched, setHideWatched] = useHideWatched()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState<Video | null>(null)

  useEffect(() => {
    // Only the latest request counts: an undo can follow a removal before its reload ends.
    let stale = false
    setLoading(true)
    setError(null)
    fetch(`/api/youtube/feed?categoryId=${categoryId}`)
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => null)
          if (r.status === 401 && body?.error === "reauth_required") {
            throw new Error("reauth_required")
          }
          throw new Error("Failed to load")
        }
        return r.json() as Promise<{
          videos: Video[]
          popular: Video[]
          watchedVideoIds: string[]
          savedVideoIds: string[]
        }>
      })
      .then(({ videos, popular, watchedVideoIds, savedVideoIds }) => {
        if (stale) return
        setVideos(videos)
        setPopular(popular)
        setWatchedSet(new Set(watchedVideoIds))
        setSavedSet(new Set(savedVideoIds))
      })
      .catch((err) => {
        if (stale) return
        if (err instanceof Error && err.message === "reauth_required") {
          setError("reauth_required")
        } else {
          setError("Could not load videos. Please try again.")
        }
      })
      .finally(() => {
        if (!stale) setLoading(false)
      })
    return () => {
      stale = true
    }
  }, [categoryId, refreshKey, setWatchedSet])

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

  function setSaved(videoId: string, saved: boolean) {
    setSavedSet((prev) => {
      const next = new Set(prev)
      if (saved) next.add(videoId)
      else next.delete(videoId)
      return next
    })
  }

  function toggleSaved(video: Video) {
    const wasSaved = savedSet.has(video.videoId)
    setSaved(video.videoId, !wasSaved)
    startTransition(async () => {
      try {
        await (wasSaved ? unsaveVideo(video.videoId) : saveVideo(video))
      } catch {
        setSaved(video.videoId, wasSaved)
        toast.error(
          wasSaved ? "Could not remove the video" : "Could not save the video",
        )
      }
    })
  }

  if (error) {
    if (error === "reauth_required") {
      return (
        <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">
            YouTube access has expired
          </p>
          <p className="mt-1 text-muted-foreground">
            Your YouTube connection needs to be renewed. Please sign out and
            sign back in.
          </p>
          <form action={signOutAction} className="mt-3">
            <button
              type="submit"
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      )
    }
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
  const hasSectionAboveLatest =
    visiblePopular.length > 0 || visibleShorts.length > 0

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
          {visiblePopular.length > 0 && (
            <AnimatedItem>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                  Popular this week
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                  {visiblePopular.map((video) => (
                    <AnimatedItem key={video.videoId}>
                      <div className="grid grid-cols-1 flex-none w-64 sm:w-72">
                        <VideoCard {...cardProps(video)} sizes="288px" />
                      </div>
                    </AnimatedItem>
                  ))}
                </div>
              </div>
            </AnimatedItem>
          )}

          {visibleShorts.length > 0 && (
            <AnimatedItem>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                  Shorts
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
                  {visibleShorts.map((video) => (
                    <AnimatedItem key={video.videoId}>
                      <div className="flex-none w-36">
                        <ShortCard {...cardProps(video)} />
                      </div>
                    </AnimatedItem>
                  ))}
                </div>
              </div>
            </AnimatedItem>
          )}

          {visibleLongForm.length > 0 && (
            <AnimatedItem>
              <div>
                {hasSectionAboveLatest && (
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                    Latest
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleLongForm.map((video) => (
                    <AnimatedItem key={video.videoId}>
                      <div className="grid grid-cols-1">
                        <VideoCard {...cardProps(video)} />
                      </div>
                    </AnimatedItem>
                  ))}
                </div>
              </div>
            </AnimatedItem>
          )}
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
