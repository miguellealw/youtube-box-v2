const YT_API = "https://www.googleapis.com/youtube/v3"

/** YouTube snippet.thumbnails keys; pick the largest URL that exists. */
type YTThumbnailSet = Partial<
  Record<
    "maxres" | "standard" | "high" | "medium" | "default",
    { url?: string; width?: number; height?: number }
  >
>

function pickBestThumbnailUrl(thumbnails?: YTThumbnailSet | null): string {
  if (!thumbnails) return ""
  const order = ["maxres", "standard", "high", "medium", "default"] as const
  for (const key of order) {
    const url = thumbnails[key]?.url
    if (url) return url
  }
  return ""
}

export interface Subscription {
  channelId: string
  channelName: string
  channelThumbnail: string
  subscriberCount: string
  description: string
}

export interface Video {
  videoId: string
  title: string
  thumbnail: string
  channelId: string
  channelName: string
  publishedAt: string
  durationSeconds?: number
  isShort?: boolean
  liveStatus?: "live" | "upcoming"
  /** upcoming only */
  scheduledStartTime?: string
  viewCount?: number
}

async function ytFetch<T>(
  path: string,
  params: Record<string, string>,
  accessToken: string,
): Promise<T> {
  const url = new URL(`${YT_API}${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`YouTube API error ${res.status}: ${err}`)
  }

  return res.json() as Promise<T>
}

interface YTSubscriptionItem {
  snippet: {
    resourceId: { channelId: string }
    title: string
    thumbnails: YTThumbnailSet
    description: string
  }
}

interface YTChannelItem {
  id: string
  snippet: { thumbnails: YTThumbnailSet }
  statistics: { subscriberCount?: string }
  contentDetails?: { relatedPlaylists: { uploads: string } }
}

interface YTPlaylistItem {
  snippet: {
    resourceId: { videoId: string }
    title: string
    thumbnails: YTThumbnailSet
    channelId: string
    channelTitle: string
    publishedAt: string
  }
}

export interface MyChannel {
  channelId: string
  title: string
  handle: string | null
  thumbnail: string
  /** null when the owner hides it */
  subscriberCount: string | null
  videoCount: string
}

/** Returns null when the Google account has no YouTube channel. */
export async function fetchMyChannel(
  accessToken: string,
): Promise<MyChannel | null> {
  const data = await ytFetch<{
    items?: {
      id: string
      snippet: { title: string; customUrl?: string; thumbnails: YTThumbnailSet }
      statistics: {
        subscriberCount?: string
        hiddenSubscriberCount?: boolean
        videoCount?: string
      }
    }[]
  }>("/channels", { part: "snippet,statistics", mine: "true" }, accessToken)

  const item = data.items?.[0]
  if (!item) return null

  return {
    channelId: item.id,
    title: item.snippet.title,
    handle: item.snippet.customUrl ?? null,
    thumbnail: pickBestThumbnailUrl(item.snippet.thumbnails),
    subscriberCount: item.statistics.hiddenSubscriberCount
      ? null
      : (item.statistics.subscriberCount ?? "0"),
    videoCount: item.statistics.videoCount ?? "0",
  }
}

/** Avatar URLs keyed by channel ID. */
export async function fetchChannelThumbnails(
  accessToken: string,
  channelIds: string[],
): Promise<Record<string, string>> {
  const thumbnails: Record<string, string> = {}
  for (let i = 0; i < channelIds.length; i += 50) {
    const data = await ytFetch<{ items?: YTChannelItem[] }>(
      "/channels",
      { part: "snippet", id: channelIds.slice(i, i + 50).join(",") },
      accessToken,
    )
    for (const item of data.items ?? []) {
      thumbnails[item.id] = pickBestThumbnailUrl(item.snippet.thumbnails)
    }
  }
  return thumbnails
}

export interface SubscriptionPage {
  items: Subscription[]
  nextPageToken: string | null
}

export async function fetchSubscriptionPage(
  accessToken: string,
  pageToken?: string,
): Promise<SubscriptionPage> {
  const params: Record<string, string> = {
    part: "snippet",
    mine: "true",
    maxResults: "50",
  }
  if (pageToken) params.pageToken = pageToken

  const data = await ytFetch<{
    items: YTSubscriptionItem[]
    nextPageToken?: string
  }>("/subscriptions", params, accessToken)

  const subs: Subscription[] = (data.items ?? []).map((item) => ({
    channelId: item.snippet.resourceId.channelId,
    channelName: item.snippet.title,
    channelThumbnail: pickBestThumbnailUrl(item.snippet.thumbnails),
    subscriberCount: "",
    description: item.snippet.description,
  }))

  if (subs.length > 0) {
    // Enrich the page's channels with subscriber counts (all fit in one batch)
    const ids = subs.map((s) => s.channelId)
    const enrichData = await ytFetch<{ items: YTChannelItem[] }>(
      "/channels",
      { part: "snippet,statistics", id: ids.join(",") },
      accessToken,
    )
    const countMap = new Map(
      (enrichData.items ?? []).map((c) => [
        c.id,
        {
          count: c.statistics.subscriberCount ?? "0",
          thumbnail: pickBestThumbnailUrl(c.snippet.thumbnails) || undefined,
        },
      ]),
    )
    for (const sub of subs) {
      const info = countMap.get(sub.channelId)
      if (info) {
        sub.subscriberCount = info.count
        if (info.thumbnail) sub.channelThumbnail = info.thumbnail
      }
    }
  }

  return { items: subs, nextPageToken: data.nextPageToken ?? null }
}

/** Parses YouTube/API ISO 8601 duration (P1DT2H3M4S). */
function parseIso8601DurationSeconds(iso: string): number {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i.exec(iso)
  if (!m) return 0
  const d = parseInt(m[1] ?? "0", 10)
  const h = parseInt(m[2] ?? "0", 10)
  const minute = parseInt(m[3] ?? "0", 10)
  const s = parseInt(m[4] ?? "0", 10)
  return d * 86400 + h * 3600 + minute * 60 + s
}

/**
 * Returns true when the best available thumbnail dimensions indicate portrait (width < height).
 * Returns null when no dimension data is available.
 */
function isPortraitThumbnail(
  thumbnails?: YTThumbnailSet | null,
): boolean | null {
  if (!thumbnails) return null
  const order = ["maxres", "standard", "high", "medium", "default"] as const
  for (const key of order) {
    const t = thumbnails[key]
    if (t?.width && t?.height) {
      return t.width < t.height
    }
  }
  return null
}

interface VideoDetails {
  durationSeconds: number
  isPortrait: boolean | null
  hasShortTag: boolean
  liveStatus?: "live" | "upcoming"
  scheduledStartTime?: string
  viewCount?: number
  title: string
  thumbnail: string
  channelId: string
  channelName: string
  publishedAt: string
}

/**
 * Fetches duration, thumbnail aspect ratio, live state and views for a list of video IDs.
 * All parts go in a single batched call — no extra quota cost.
 */
async function fetchVideoDetailsMap(
  accessToken: string,
  videoIds: string[],
): Promise<Map<string, VideoDetails>> {
  const map = new Map<string, VideoDetails>()
  const unique = [...new Set(videoIds)]
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50)
    const data = await ytFetch<{
      items?: {
        id: string
        contentDetails: { duration: string }
        snippet: {
          title: string
          channelId: string
          channelTitle: string
          publishedAt: string
          thumbnails: YTThumbnailSet
          description?: string
          tags?: string[]
          liveBroadcastContent?: "live" | "upcoming" | "none"
        }
        statistics?: { viewCount?: string }
        liveStreamingDetails?: { scheduledStartTime?: string }
      }[]
    }>(
      "/videos",
      {
        part: "contentDetails,snippet,statistics,liveStreamingDetails",
        id: batch.join(","),
      },
      accessToken,
    )
    for (const item of data.items ?? []) {
      const desc = (item.snippet.description ?? "").toLowerCase()
      const tags = (item.snippet.tags ?? []).map((t: string) => t.toLowerCase())
      const hasShortTag =
        desc.includes("#shorts") ||
        desc.includes("#short") ||
        tags.includes("shorts") ||
        tags.includes("short")
      // liveStreamingDetails persists after a broadcast ends, so it can't tell current state
      const broadcast = item.snippet.liveBroadcastContent
      const liveStatus =
        broadcast === "live" || broadcast === "upcoming" ? broadcast : undefined
      const views = item.statistics?.viewCount
      map.set(item.id, {
        durationSeconds: parseIso8601DurationSeconds(
          item.contentDetails.duration,
        ),
        isPortrait: isPortraitThumbnail(item.snippet.thumbnails),
        hasShortTag,
        liveStatus,
        scheduledStartTime:
          liveStatus === "upcoming"
            ? item.liveStreamingDetails?.scheduledStartTime
            : undefined,
        viewCount: views === undefined ? undefined : Number(views),
        title: item.snippet.title,
        thumbnail: pickBestThumbnailUrl(item.snippet.thumbnails),
        channelId: item.snippet.channelId,
        channelName: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
      })
    }
  }
  return map
}

const SHORT_MAX_SECONDS = 180

function applyDetails(v: Video, d: VideoDetails | undefined) {
  if (d === undefined) {
    v.isShort = true // no data — treat conservatively as Short
    return
  }
  v.viewCount = d.viewCount
  if (d.liveStatus) {
    v.liveStatus = d.liveStatus
    v.scheduledStartTime = d.scheduledStartTime
    v.isShort = false
    return
  }
  // 0 means unknown (e.g. a stream that just ended is still "P0D")
  v.durationSeconds = d.durationSeconds || undefined
  const tooShort =
    d.durationSeconds > 0 && d.durationSeconds <= SHORT_MAX_SECONDS
  v.isShort = d.hasShortTag || d.isPortrait === true || tooShort
}

/** Videos in the order requested; deleted and private ones are left out. */
export async function fetchVideosByIds(
  accessToken: string,
  videoIds: string[],
): Promise<Video[]> {
  const details = await fetchVideoDetailsMap(accessToken, videoIds)
  return videoIds.flatMap((videoId) => {
    const d = details.get(videoId)
    if (!d) return []
    const video: Video = {
      videoId,
      title: d.title,
      thumbnail: d.thumbnail,
      channelId: d.channelId,
      channelName: d.channelName,
      publishedAt: d.publishedAt,
    }
    applyDetails(video, d)
    return [video]
  })
}

export async function fetchUploadsPlaylistId(
  accessToken: string,
  channelId: string,
): Promise<string> {
  const data = await ytFetch<{ items: YTChannelItem[] }>(
    "/channels",
    { part: "contentDetails", id: channelId },
    accessToken,
  )
  const playlist = data.items?.[0]?.contentDetails?.relatedPlaylists.uploads
  if (!playlist) throw new Error(`No uploads playlist for channel ${channelId}`)
  return playlist
}

export async function fetchRecentVideos(
  accessToken: string,
  uploadsPlaylistId: string,
): Promise<Video[]> {
  const data = await ytFetch<{ items: YTPlaylistItem[] }>(
    "/playlistItems",
    {
      part: "snippet",
      playlistId: uploadsPlaylistId,
      maxResults: "50",
    },
    accessToken,
  )

  const videos = (data.items ?? []).map((item) => ({
    videoId: item.snippet.resourceId.videoId,
    title: item.snippet.title,
    thumbnail: pickBestThumbnailUrl(item.snippet.thumbnails),
    channelId: item.snippet.channelId,
    channelName: item.snippet.channelTitle,
    publishedAt: item.snippet.publishedAt,
    durationSeconds: undefined as number | undefined,
    isShort: undefined as boolean | undefined,
    liveStatus: undefined as Video["liveStatus"],
    scheduledStartTime: undefined as string | undefined,
    viewCount: undefined as number | undefined,
  }))

  if (videos.length > 0) {
    const details = await fetchVideoDetailsMap(
      accessToken,
      videos.map((v) => v.videoId),
    )
    for (const v of videos) applyDetails(v, details.get(v.videoId))
  }

  return videos
}
