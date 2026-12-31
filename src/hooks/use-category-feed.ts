"use client"

import { useEffect, useState } from "react"
import type { Video } from "@/lib/youtube"

/** Loads a category's feed, and passes on which videos are watched and saved. */
export function useCategoryFeed(
  categoryId: string,
  refreshKey: number,
  setWatchedSet: (watched: Set<string>) => void,
  setSavedSet: (saved: Set<string>) => void,
) {
  const [videos, setVideos] = useState<Video[]>([])
  const [popular, setPopular] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  }, [categoryId, refreshKey, setWatchedSet, setSavedSet])

  return { videos, popular, loading, error }
}
