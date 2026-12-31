"use client"

import Image from "next/image"
import { SaveButton } from "@/components/save-button"
import { ProgressBar } from "@/components/video-progress"
import { WatchedToggle } from "@/components/watched-toggle"
import {
  formatDuration,
  formatRelativeTime,
  formatScheduledStart,
  formatViews,
} from "@/lib/format"
import { playInApp } from "@/lib/play-in-app"
import { cn } from "@/lib/utils"
import type { Video } from "@/lib/youtube"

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
        <WatchedToggle
          isWatched={isWatched}
          isPending={isPending}
          onToggle={onToggleWatched}
        />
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
