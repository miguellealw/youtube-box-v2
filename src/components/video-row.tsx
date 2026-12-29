"use client"

import Image from "next/image"
import {
  formatDuration,
  formatRelativeTime,
  formatViews,
  playInApp,
} from "@/components/video-card"
import { ProgressBar } from "@/components/video-progress"
import type { Video } from "@/lib/youtube"

export function VideoRow({
  video,
  channelThumbnail,
  onPlay,
  actions,
  children,
}: {
  video: Video
  channelThumbnail?: string
  onPlay: () => void
  actions: React.ReactNode
  /** Shown under the details; links and buttons here stay clickable */
  children?: React.ReactNode
}) {
  const badge =
    video.liveStatus === "live"
      ? "LIVE"
      : video.durationSeconds !== undefined && formatDuration(video.durationSeconds)

  return (
    <li className="group relative flex gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50 sm:gap-4">
      <div className="relative aspect-video w-32 shrink-0 self-start overflow-hidden rounded-lg bg-muted sm:w-44">
        {video.thumbnail && (
          <Image src={video.thumbnail} alt="" fill sizes="176px" className="object-cover" />
        )}
        {badge && (
          <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[11px] font-medium leading-none text-white tabular-nums">
            {badge}
          </span>
        )}
        <ProgressBar videoId={video.videoId} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        {/* The ::after stretches the link over the whole row. */}
        <a
          href={`https://www.youtube.com/watch?v=${video.videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => playInApp(e, onPlay)}
          className="line-clamp-2 text-sm font-medium leading-snug after:absolute after:inset-0 after:rounded-xl group-hover:text-primary"
        >
          {video.title}
        </a>
        <div className="flex max-w-full items-center gap-2 py-1 text-xs text-muted-foreground">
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
        <p className="text-xs text-muted-foreground">
          {[
            video.viewCount !== undefined && formatViews(video.viewCount),
            formatRelativeTime(video.publishedAt),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 [&>a]:relative [&>a]:z-10">
          {children}
        </div>
      </div>

      <div className="relative z-10 flex shrink-0 flex-col gap-1 self-start">{actions}</div>
    </li>
  )
}
