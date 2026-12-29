"use client"

import { startTransition, useState } from "react"
import Link from "next/link"
import { Bookmark, CheckCircle2, Circle, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { restoreVideo, unsaveVideo } from "@/actions/saved"
import { SaveLinkForm } from "@/components/save-link-form"
import { VideoRow } from "@/components/video-row"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useWatched } from "@/hooks/use-watched"
import type { Video } from "@/lib/youtube"

export type SavedTab = "saved" | "archived" | "watched"

const EMPTY: Record<SavedTab, [string, string]> = {
  saved: ["Nothing saved.", "Use the bookmark on a video, or paste a link above."],
  archived: ["Nothing archived.", "Saved videos you don’t get to in time end up here."],
  watched: ["Nothing watched yet.", "Videos you mark as watched show up here."],
}

export type SavedItem = {
  video: Video
  daysLeft?: number
  channelThumbnail?: string
  categories: { id: string; name: string; emoji: string | null }[]
}

export function SavedList({ tab, items }: { tab: SavedTab; items: SavedItem[] }) {
  const { watchedSet, setWatchedSet, pendingIds, toggleWatched, markWatched } = useWatched(
    tab === "watched" ? items.map((i) => i.video.videoId) : []
  )
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [playing, setPlaying] = useState<Video | null>(null)
  const [previousItems, setPreviousItems] = useState(items)

  // Videos that a refresh brings in take the server's state over anything set here earlier.
  if (items !== previousItems) {
    setPreviousItems(items)
    const known = new Set(previousItems.map((i) => i.video.videoId))
    const added = items.map((i) => i.video.videoId).filter((id) => !known.has(id))
    if (added.length) {
      setRemoved((prev) => new Set([...prev].filter((id) => !added.includes(id))))
      setWatchedSet((prev) => {
        const next = new Set(prev)
        for (const id of added) {
          if (tab === "watched") next.add(id)
          else next.delete(id)
        }
        return next
      })
    }
  }

  function hide(videoId: string, action: () => Promise<void>, errorMessage: string) {
    setRemoved((prev) => new Set(prev).add(videoId))
    startTransition(async () => {
      try {
        await action()
      } catch {
        toast.error(errorMessage)
        setRemoved((prev) => {
          const next = new Set(prev)
          next.delete(videoId)
          return next
        })
      }
    })
  }

  // A video removed or watched on this page can come back by pasting its link.
  function show(videoId: string) {
    const without = (prev: Set<string>) => new Set([...prev].filter((id) => id !== videoId))
    setRemoved(without)
    setWatchedSet(without)
  }

  // Marking or unmarking a video as watched moves it to another tab.
  const visible = items.filter(
    ({ video }) =>
      !removed.has(video.videoId) && watchedSet.has(video.videoId) === (tab === "watched")
  )

  return (
    <>
      {tab === "saved" && <SaveLinkForm onSaved={show} />}

      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          <p>{EMPTY[tab][0]}</p>
          <p className="text-sm mt-1">{EMPTY[tab][1]}</p>
        </div>
      ) : (
        <ul className="-mx-2 divide-y divide-border/50">
          {visible.map(({ video, daysLeft, channelThumbnail, categories }) => {
            const isWatched = watchedSet.has(video.videoId)
            return (
              <VideoRow
                key={video.videoId}
                video={video}
                channelThumbnail={channelThumbnail}
                onPlay={() => setPlaying(video)}
                actions={
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
                      title={isWatched ? "Mark as unwatched" : "Mark as watched"}
                      aria-disabled={pendingIds.has(video.videoId)}
                      onClick={() => toggleWatched(video.videoId)}
                    >
                      {isWatched ? <CheckCircle2 className="text-primary" /> : <Circle />}
                    </Button>
                    {tab === "archived" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Save again"
                        title="Save again"
                        onClick={() =>
                          hide(video.videoId, () => restoreVideo(video.videoId), "Could not restore the video")
                        }
                      >
                        <RotateCcw />
                      </Button>
                    )}
                    {tab !== "watched" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove from saved"
                        title="Remove from saved"
                        onClick={() =>
                          hide(video.videoId, () => unsaveVideo(video.videoId), "Could not remove the video")
                        }
                      >
                        <Bookmark className="fill-current" />
                      </Button>
                    )}
                  </>
                }
              >
                {daysLeft !== undefined && (
                  <Badge variant={daysLeft <= 3 ? "destructive" : "outline"}>
                    {daysLeft === 1 ? "1 day left" : `${daysLeft} days left`}
                  </Badge>
                )}
                {categories.map((c) => (
                  <Badge key={c.id} variant="secondary" render={<Link href={`/categories/${c.id}`} />}>
                    {c.emoji ?? "📁"} {c.name}
                  </Badge>
                ))}
                {categories.length === 0 && <Badge variant="outline">No category</Badge>}
              </VideoRow>
            )
          })}
        </ul>
      )}

      <VideoPlayerDialog video={playing} onClose={() => setPlaying(null)} onWatched={markWatched} />
    </>
  )
}
