"use client"

import { startTransition, useState } from "react"
import { toast } from "sonner"
import { saveVideo, unsaveVideo } from "@/actions/saved"
import type { Video } from "@/lib/youtube"

/** Which videos are saved, updated optimistically. */
export function useSaved() {
  const [savedSet, setSavedSet] = useState<Set<string>>(new Set())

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

  return { savedSet, setSavedSet, toggleSaved }
}
