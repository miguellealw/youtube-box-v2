"use client"

import Image from "next/image"
import { SaveButton } from "@/components/save-button"
import { WatchedToggle } from "@/components/watched-toggle"
import { formatDuration, formatRelativeTime } from "@/lib/format"
import { playInApp } from "@/lib/play-in-app"
import { cn } from "@/lib/utils"
import type { Video } from "@/lib/youtube"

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
        <WatchedToggle
          isWatched={isWatched}
          isPending={isPending}
          onToggle={onToggleWatched}
        />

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
