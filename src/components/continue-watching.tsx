"use client"

import {
  startTransition,
  useDeferredValue,
  useState,
  ViewTransition,
} from "react"
import { X } from "lucide-react"
import { toast } from "sonner"
import { clearProgress, restoreProgress } from "@/actions/progress"
import { AnimatedItem } from "@/components/animated-item"
import { VideoCard } from "@/components/video-card"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { useSetProgress } from "@/components/video-progress"
import { useWatched } from "@/hooks/use-watched"
import { undoToast } from "@/lib/undo-toast"
import type { Video } from "@/lib/youtube"

export type ContinueItem = {
  video: Video
  updatedAt: number
  channelThumbnail?: string
}

// A video watched again after being removed gets a new key, so it reappears.
const itemKey = ({ video, updatedAt }: ContinueItem) =>
  `${video.videoId}:${updatedAt}`

export function ContinueWatching({ items }: { items: ContinueItem[] }) {
  const { watchedSet, pendingIds, toggleWatched, markWatched } = useWatched()
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [playing, setPlaying] = useState<Video | null>(null)
  const setProgress = useSetProgress()

  // The restored row has the same key, so it has to leave the removed set.
  function unhide(item: ContinueItem) {
    setRemoved((prev) => {
      const next = new Set(prev)
      next.delete(itemKey(item))
      return next
    })
  }

  function remove(item: ContinueItem) {
    setRemoved((prev) => new Set(prev).add(itemKey(item)))
    startTransition(async () => {
      try {
        const row = await clearProgress(item.video.videoId)
        setProgress(item.video.videoId, null)
        if (!row) return
        undoToast(
          "Removed from Continue watching",
          async () => {
            if (await restoreProgress(row)) {
              setProgress(
                row.videoId,
                row.positionSeconds / row.durationSeconds,
              )
            }
            unhide(item)
          },
          "Could not restore the video",
        )
      } catch {
        toast.error("Could not remove the video")
        unhide(item)
      }
    })
  }

  // Deferred so that cards animate in and out.
  const hiddenSet = useDeferredValue(removed)
  const listedWatchedSet = useDeferredValue(watchedSet)
  const visible = items.filter(
    (item) =>
      !hiddenSet.has(itemKey(item)) &&
      !listedWatchedSet.has(item.video.videoId),
  )

  return (
    <>
      {visible.length > 0 && (
        <ViewTransition default="none" enter="item-enter" exit="item-exit">
          <section className="space-y-2">
            <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Continue watching
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {visible.map((item) => (
                <AnimatedItem key={item.video.videoId}>
                  <div className="relative grid flex-none w-56 grid-cols-1">
                    <VideoCard
                      video={item.video}
                      channelThumbnail={item.channelThumbnail}
                      sizes="224px"
                      isPending={pendingIds.has(item.video.videoId)}
                      onToggleWatched={() => toggleWatched(item.video.videoId)}
                      onPlay={() => setPlaying(item.video)}
                    />
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      aria-label={`Remove ${item.video.title} from Continue watching`}
                      title="Remove"
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </AnimatedItem>
              ))}
            </div>
          </section>
        </ViewTransition>
      )}

      <VideoPlayerDialog
        video={playing}
        onClose={() => setPlaying(null)}
        onWatched={markWatched}
      />
    </>
  )
}
