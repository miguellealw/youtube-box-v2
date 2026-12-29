import { startTransition, useState } from "react"
import { toggleWatched as toggleWatchedAction } from "@/actions/videos"

/** Watched state shared by every card of a video, so duplicates stay in step. */
export function useWatched(initialIds: string[] = []) {
  const [watchedSet, setWatchedSet] = useState(() => new Set(initialIds))
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())

  function save(videoId: string, currentlyWatched: boolean) {
    setWatchedSet((prev) => {
      const next = new Set(prev)
      if (currentlyWatched) next.delete(videoId)
      else next.add(videoId)
      return next
    })
    setPendingIds((prev) => new Set(prev).add(videoId))
    startTransition(async () => {
      try {
        await toggleWatchedAction(videoId, currentlyWatched)
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev)
          next.delete(videoId)
          return next
        })
      }
    })
  }

  function toggleWatched(videoId: string) {
    if (!pendingIds.has(videoId)) save(videoId, watchedSet.has(videoId))
  }

  function markWatched(videoId: string) {
    if (!watchedSet.has(videoId)) save(videoId, false)
  }

  return { watchedSet, setWatchedSet, pendingIds, toggleWatched, markWatched }
}
