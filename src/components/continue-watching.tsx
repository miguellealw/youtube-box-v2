"use client"

import { startTransition, useState } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"
import { clearProgress } from "@/actions/progress"
import { VideoCard } from "@/components/video-card"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { useSetProgress } from "@/components/video-progress"
import { useWatched } from "@/hooks/use-watched"
import type { Video } from "@/lib/youtube"

export type ContinueItem = { video: Video; updatedAt: number; channelThumbnail?: string }

// A video watched again after being removed gets a new key, so it reappears.
const itemKey = ({ video, updatedAt }: ContinueItem) => `${video.videoId}:${updatedAt}`

export function ContinueWatching({ items }: { items: ContinueItem[] }) {
  const { watchedSet, pendingIds, toggleWatched, markWatched } = useWatched()
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [playing, setPlaying] = useState<Video | null>(null)
  const setProgress = useSetProgress()

  function remove(item: ContinueItem) {
    setRemoved((prev) => new Set(prev).add(itemKey(item)))
    startTransition(async () => {
      try {
        await clearProgress(item.video.videoId)
        setProgress(item.video.videoId, null)
      } catch {
        toast.error("Could not remove the video")
        setRemoved((prev) => {
          const next = new Set(prev)
          next.delete(itemKey(item))
          return next
        })
      }
    })
  }

  const visible = items.filter(
    (item) => !removed.has(itemKey(item)) && !watchedSet.has(item.video.videoId)
  )

  return (
    <>
      {visible.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Continue watching
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
            {visible.map((item) => (
              <div key={item.video.videoId} className="relative grid flex-none w-56 grid-cols-1">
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
            ))}
          </div>
        </section>
      )}

      <VideoPlayerDialog video={playing} onClose={() => setPlaying(null)} onWatched={markWatched} />
    </>
  )
}
