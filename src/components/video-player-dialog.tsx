"use client"

import { useEffect, useRef, useState } from "react"
import { ExternalLink } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import type { Video } from "@/lib/youtube"

const PLAYING = 1
const ENDED = 0
const WATCHED_RATIO = 0.9

type YTPlayer = {
  destroy(): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
  getVideoData?(): { isLive?: boolean }
}

type YTNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      width: string
      height: string
      playerVars: Record<string, string | number>
      events: {
        onReady?: () => void
        onStateChange?: (event: { data: number }) => void
        onError?: (event: { data: number }) => void
      }
    }
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

function loadYouTubeApi() {
  apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT)
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    const script = document.createElement("script")
    script.src = "https://www.youtube.com/iframe_api"
    script.onerror = () => {
      script.remove()
      apiPromise = null
      reject(new Error("Could not load the YouTube player"))
    }
    document.head.appendChild(script)
  })
  return apiPromise
}

function youtubeUrl(video: Video) {
  return video.isShort
    ? `https://www.youtube.com/shorts/${video.videoId}`
    : `https://www.youtube.com/watch?v=${video.videoId}`
}

function Player({ video, onWatched }: { video: Video; onWatched: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onWatchedRef = useRef(onWatched)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    onWatchedRef.current = onWatched
  }, [onWatched])

  useEffect(() => {
    let player: YTPlayer | undefined
    let interval: number | undefined
    let cancelled = false
    let reported = false
    // The API replaces this element with an iframe, so React must not own it.
    const target = document.createElement("div")
    containerRef.current?.appendChild(target)

    function reportWatched() {
      if (reported || video.liveStatus === "upcoming") return
      reported = true
      onWatchedRef.current()
    }

    function checkProgress() {
      if (!player || player.getPlayerState() !== PLAYING) return
      // A live stream's duration is its elapsed time, so the ratio is meaningless.
      // isLive is undocumented; it only covers streams that started after our data was fetched.
      if (video.liveStatus === "live" || player.getVideoData?.().isLive) return
      const duration = player.getDuration()
      if (duration > 0 && player.getCurrentTime() / duration >= WATCHED_RATIO) reportWatched()
    }

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return
        player = new YT.Player(target, {
          videoId: video.videoId,
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => {
              interval = window.setInterval(checkProgress, 1000)
            },
            onStateChange: ({ data }) => {
              if (data === ENDED) reportWatched()
            },
            onError: ({ data }) => {
              setError(
                data === 101 || data === 150
                  ? "The owner of this video doesn't allow it to be played outside YouTube."
                  : "This video can't be played here."
              )
            },
          },
        })
      })
      .catch(() => {
        if (!cancelled) setError("Could not load the YouTube player.")
      })

    return () => {
      cancelled = true
      window.clearInterval(interval)
      player?.destroy()
      containerRef.current?.replaceChildren()
      target.remove()
    }
  }, [video.videoId, video.liveStatus])

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-lg bg-black",
        video.isShort ? "aspect-[9/16]" : "aspect-video"
      )}
    >
      <div ref={containerRef} className="absolute inset-0 [&>iframe]:size-full" />
      {error && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black p-4 text-center text-white"
        >
          <p>{error}</p>
          <a
            href={youtubeUrl(video)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black hover:bg-white/90"
          >
            Watch on YouTube
          </a>
        </div>
      )}
    </div>
  )
}

export function VideoPlayerDialog({
  video,
  onClose,
  onWatched,
}: {
  video: Video | null
  onClose: () => void
  onWatched: (videoId: string) => void
}) {
  // Keeps the content in place while the dialog animates closed.
  const [shown, setShown] = useState(video)
  if (video && video !== shown) setShown(video)

  return (
    <Dialog open={video !== null} onOpenChange={(open) => !open && onClose()}>
      {shown && (
        <DialogContent
          className={cn(
            "max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] grid-cols-[minmax(0,1fr)] gap-3 overflow-y-auto sm:max-w-[calc(100vw-2rem)]",
            // Width follows the available height so the whole player stays on screen.
            shown.isShort
              ? "w-[max(16rem,calc((100dvh-10rem)*9/16+2rem))]"
              : "w-[min(64rem,max(20rem,calc((100dvh-10rem)*16/9+2rem)))]"
          )}
        >
          <DialogTitle className="line-clamp-1 pr-8 leading-snug">{shown.title}</DialogTitle>
          <Player
            key={shown.videoId}
            video={shown}
            onWatched={() => onWatched(shown.videoId)}
          />
          <a
            href={youtubeUrl(shown)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 justify-self-end text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open on YouTube
          </a>
        </DialogContent>
      )}
    </Dialog>
  )
}
