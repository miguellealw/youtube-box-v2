"use client"

import { startTransition, useDeferredValue, useState } from "react"
import Link from "next/link"
import { Bookmark, CheckCircle2, Circle, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { restoreVideo, undoUnsaveVideo, unsaveVideo } from "@/actions/saved"
import { AnimatedItem } from "@/components/animated-item"
import { SaveLinkForm } from "@/components/save-link-form"
import { VideoRow } from "@/components/video-row"
import { VideoPlayerDialog } from "@/components/video-player-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useSavedSort, type SavedSort } from "@/hooks/use-saved-sort"
import { useWatched } from "@/hooks/use-watched"
import { undoToast } from "@/lib/undo-toast"
import { cn } from "@/lib/utils"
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
        unhide(videoId)
      }
    })
  }

  function unhide(videoId: string) {
    setRemoved((prev) => {
      const next = new Set(prev)
      next.delete(videoId)
      return next
    })
  }

  function remove(videoId: string) {
    hide(
      videoId,
      async () => {
        const row = await unsaveVideo(videoId)
        if (!row) return
        undoToast(
          "Removed from saved",
          async () => {
            await undoUnsaveVideo(row)
            unhide(videoId)
          },
          "Could not restore the video"
        )
      },
      "Could not remove the video"
    )
  }

  // A video removed or watched on this page can come back by pasting its link.
  function show(videoId: string) {
    const without = (prev: Set<string>) => new Set([...prev].filter((id) => id !== videoId))
    setRemoved(without)
    setWatchedSet(without)
  }

  // Marking or unmarking a video as watched moves it to another tab.
  // Deferred so that rows animate in, out and into a new order.
  const [sort, setSort] = useSavedSort()
  const listedSort = useDeferredValue(sort)
  const hiddenSet = useDeferredValue(removed)
  const listedWatchedSet = useDeferredValue(watchedSet)
  // The server sends saved videos expiring soonest first, which is also oldest save first.
  const sorted = tab === "saved" && listedSort === "recent" ? items.toReversed() : items
  const visible = sorted.filter(
    ({ video }) =>
      !hiddenSet.has(video.videoId) &&
      listedWatchedSet.has(video.videoId) === (tab === "watched")
  )

  return (
    <>
      {tab === "saved" && <SaveLinkForm onSaved={show} />}

      {tab === "saved" && visible.length > 1 && (
        <label className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SavedSort)}
            // 16px on small screens stops iOS zooming in on focus.
            className="h-8 rounded-lg border border-input bg-background px-2 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          >
            <option value="expiring">Expiring soon</option>
            <option value="recent">Recently saved</option>
          </select>
        </label>
      )}

      {visible.length === 0 && (
        <AnimatedItem>
          <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
            <p>{EMPTY[tab][0]}</p>
            <p className="text-sm mt-1">{EMPTY[tab][1]}</p>
          </div>
        </AnimatedItem>
      )}
      {/* Stays mounted so the last row can animate out. */}
      <ul className={cn("-mx-2 divide-y divide-border/50", visible.length === 0 && "hidden")}>
          {visible.map(({ video, daysLeft, channelThumbnail, categories }) => {
            const isWatched = watchedSet.has(video.videoId)
            return (
              <AnimatedItem key={video.videoId}>
                <VideoRow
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
                          onClick={() => remove(video.videoId)}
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
              </AnimatedItem>
            )
          })}
      </ul>

      <VideoPlayerDialog video={playing} onClose={() => setPlaying(null)} onWatched={markWatched} />
    </>
  )
}
