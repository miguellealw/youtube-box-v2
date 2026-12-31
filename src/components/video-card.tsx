"use client"

import Image from "next/image"
import { Bookmark, CheckCircle2, Circle } from "lucide-react"
import { ProgressBar } from "@/components/video-progress"
import { usePop } from "@/hooks/use-pop"
import { cn } from "@/lib/utils"
import type { Video } from "@/lib/youtube"

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  return `${m}:${String(s).padStart(2, "0")}`
}

// Modified and non-primary clicks keep the browser's link behaviour.
export function playInApp(e: React.MouseEvent, onPlay?: () => void) {
  if (
    !onPlay ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey
  )
    return
  e.preventDefault()
  onPlay()
}

export function formatRelativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

const viewCountFormat = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})

export function formatViews(count: number) {
  return `${viewCountFormat.format(count)} ${count === 1 ? "view" : "views"}`
}

function formatScheduledStart(dateStr: string) {
  return new Date(dateStr).toLocaleString("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function SaveButton({
  isSaved,
  onToggle,
  className,
}: {
  isSaved: boolean
  onToggle: () => void
  className?: string
}) {
  const { pop, iconProps } = usePop()

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        pop()
        onToggle()
      }}
      aria-label={isSaved ? "Remove from saved" : "Save for later"}
      className={cn(
        "absolute right-1.5 rounded-full bg-black/60 p-1 text-white transition-opacity",
        isSaved
          ? "opacity-100"
          : "opacity-0 group-hover:opacity-80 hover:!opacity-100 focus-visible:opacity-100 max-sm:opacity-70",
        className,
      )}
    >
      <Bookmark
        {...iconProps}
        className={cn("h-4 w-4", isSaved && "fill-white", iconProps.className)}
      />
    </button>
  )
}

export function ShortCard({
  video,
  isWatched = false,
  isPending = false,
  onToggleWatched,
  onPlay,
  isSaved = false,
  onToggleSaved,
}: {
  video: Video
  isWatched?: boolean
  isPending?: boolean
  onToggleWatched?: () => void
  onPlay?: () => void
  isSaved?: boolean
  onToggleSaved?: () => void
}) {
  const { pop, iconProps } = usePop()

  function handleToggleWatched(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!isPending) pop()
    onToggleWatched?.()
  }

  return (
    <a
      href={`https://www.youtube.com/shorts/${video.videoId}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => playInApp(e, onPlay)}
      className={cn(
        "group relative block overflow-hidden rounded-xl border border-border/80 bg-muted shadow-sm ring-1 ring-foreground/5 transition-all hover:border-border hover:shadow-md hover:ring-primary/10",
        isWatched && "opacity-50 grayscale",
      )}
    >
      <div className="relative aspect-[9/16] overflow-hidden">
        {video.thumbnail ? (
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            sizes="160px"
            className="object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="absolute inset-0 bg-muted" />
        )}

        {/* gradient for text legibility */}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />

        {/* watched toggle */}
        <button
          type="button"
          onClick={handleToggleWatched}
          aria-disabled={isPending}
          aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
          className={cn(
            "absolute top-1.5 left-1.5 rounded-full transition-all duration-150",
            "text-white drop-shadow-sm flex items-center gap-1",
            "max-sm:bg-black/40 max-sm:p-1",
            isWatched
              ? "opacity-100 max-sm:pr-2"
              : "opacity-0 group-hover:opacity-80 hover:!opacity-100 max-sm:opacity-70",
          )}
        >
          {isWatched ? (
            <CheckCircle2
              {...iconProps}
              className={cn(
                "h-5 w-5 fill-white text-black/60",
                iconProps.className,
              )}
            />
          ) : (
            <Circle
              {...iconProps}
              className={cn("h-5 w-5", iconProps.className)}
            />
          )}
          {isWatched && (
            <span className="inline text-xs font-medium leading-none">
              Watched
            </span>
          )}
        </button>

        {onToggleSaved && (
          <SaveButton
            isSaved={isSaved}
            onToggle={onToggleSaved}
            className="top-7"
          />
        )}

        {/* duration badge */}
        {video.durationSeconds !== undefined && (
          <span className="absolute top-1.5 right-1.5 rounded bg-black/70 px-1 py-0.5 text-[10px] font-medium leading-none text-white tabular-nums">
            {formatDuration(video.durationSeconds)}
          </span>
        )}

        {/* text overlay */}
        <div className="absolute inset-x-0 bottom-0 p-2 space-y-0.5">
          <p className="text-xs font-semibold text-white line-clamp-2 leading-snug drop-shadow">
            {video.title}
          </p>
          <div className="flex items-center justify-between text-[10px] text-white/70">
            <span className="truncate">{video.channelName}</span>
            <span className="shrink-0 ml-1">
              {formatRelativeTime(video.publishedAt)}
            </span>
          </div>
        </div>
      </div>
    </a>
  )
}

export function VideoCard({
  video,
  isWatched = false,
  isPending = false,
  onToggleWatched,
  onPlay,
  isSaved = false,
  onToggleSaved,
  channelThumbnail,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
}: {
  video: Video
  isWatched?: boolean
  isPending?: boolean
  onToggleWatched?: () => void
  onPlay?: () => void
  isSaved?: boolean
  onToggleSaved?: () => void
  channelThumbnail?: string | null
  sizes?: string
}) {
  const { pop, iconProps } = usePop()

  function handleToggleWatched(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!isPending) pop()
    onToggleWatched?.()
  }

  return (
    <a
      href={`https://www.youtube.com/watch?v=${video.videoId}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => playInApp(e, onPlay)}
      className={cn(
        "group flex flex-col gap-2 overflow-hidden rounded-xl border border-border/80 bg-card text-card-foreground shadow-sm ring-foreground/5 ring-1 transition-all hover:border-border hover:shadow-md hover:ring-primary/10",
        isWatched && "opacity-50 grayscale",
      )}
    >
      <div className="relative aspect-video bg-muted overflow-hidden">
        {video.thumbnail ? (
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            sizes={sizes}
            className="object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <div className="absolute inset-0 bg-muted" />
        )}
        {onToggleSaved && (
          <SaveButton
            isSaved={isSaved}
            onToggle={onToggleSaved}
            className="top-1.5"
          />
        )}
        {video.liveStatus && (
          <span
            className={cn(
              "absolute bottom-1.5 right-1.5 rounded px-1 py-0.5 text-[11px] font-semibold uppercase leading-none text-white",
              video.liveStatus === "live" ? "bg-red-600" : "bg-black/80",
            )}
          >
            {video.liveStatus === "live" ? "Live" : "Upcoming"}
          </span>
        )}
        {video.durationSeconds !== undefined && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1 py-0.5 text-[11px] font-medium leading-none text-white tabular-nums">
            {formatDuration(video.durationSeconds)}
          </span>
        )}
        <ProgressBar videoId={video.videoId} />
        <button
          type="button"
          onClick={handleToggleWatched}
          aria-disabled={isPending}
          aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
          className={cn(
            "absolute top-1.5 left-1.5 rounded-full transition-all duration-150",
            "text-white drop-shadow-sm flex items-center gap-1",
            "max-sm:bg-black/40 max-sm:p-1",
            isWatched
              ? "opacity-100 max-sm:pr-2"
              : "opacity-0 group-hover:opacity-80 hover:!opacity-100 max-sm:opacity-70",
          )}
        >
          {isWatched ? (
            <CheckCircle2
              {...iconProps}
              className={cn(
                "h-5 w-5 fill-white text-black/60",
                iconProps.className,
              )}
            />
          ) : (
            <Circle
              {...iconProps}
              className={cn("h-5 w-5", iconProps.className)}
            />
          )}
          {isWatched && (
            <span className="inline text-xs font-medium leading-none">
              Watched
            </span>
          )}
        </button>
      </div>
      <div className="px-3 pb-3 pt-0.5 space-y-1">
        <p className="text-sm font-medium line-clamp-2 leading-snug group-hover:text-primary transition-colors">
          {video.title}
        </p>
        <div className="text-xs text-muted-foreground">
          <div className="flex items-center gap-2 py-1">
            {channelThumbnail && (
              <Image
                src={channelThumbnail}
                alt=""
                width={20}
                height={20}
                className="shrink-0 rounded-full"
              />
            )}
            <p className="truncate">{video.channelName}</p>
          </div>
          <p className="truncate">
            {video.liveStatus === "upcoming"
              ? video.scheduledStartTime &&
                formatScheduledStart(video.scheduledStartTime)
              : [
                  video.viewCount !== undefined && formatViews(video.viewCount),
                  formatRelativeTime(video.publishedAt),
                ]
                  .filter(Boolean)
                  .join(" · ")}
          </p>
        </div>
      </div>
    </a>
  )
}
