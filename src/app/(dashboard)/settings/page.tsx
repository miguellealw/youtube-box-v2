import { Suspense } from "react"
import { ExternalLink, LogOut } from "lucide-react"
import { auth } from "@/auth"
import { reconnectGoogleAction, signOutAction } from "@/actions/auth"
import { ThemeSelect } from "@/components/theme-select"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cached, CACHE_KEYS, CACHE_TTL } from "@/lib/cache"
import { getAccessToken, ReauthRequiredError } from "@/lib/tokens"
import { fetchMyChannel, type MyChannel } from "@/lib/youtube"

const compact = new Intl.NumberFormat("en", { notation: "compact" })

function Avatar({ src }: { src?: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" referrerPolicy="no-referrer" className="size-12 shrink-0 rounded-full object-cover" />
  ) : (
    <div className="size-12 shrink-0 rounded-full bg-muted" />
  )
}

async function YouTubeChannel({ userId }: { userId: string }) {
  let channel: MyChannel | null
  try {
    channel = await cached(CACHE_KEYS.myChannel(userId), CACHE_TTL.myChannel, async () =>
      fetchMyChannel(await getAccessToken(userId))
    )
  } catch (err) {
    if (err instanceof ReauthRequiredError) {
      return (
        <form action={reconnectGoogleAction} className="space-y-3">
          <p className="text-muted-foreground">Your Google session expired.</p>
          <Button type="submit" variant="outline">Sign in again</Button>
        </form>
      )
    }
    console.error("settings channel error:", err)
    return <p className="text-muted-foreground">Couldn’t load your YouTube channel.</p>
  }

  if (!channel) {
    return <p className="text-muted-foreground">This Google account has no YouTube channel.</p>
  }

  const details = [
    channel.handle,
    channel.subscriberCount && `${compact.format(Number(channel.subscriberCount))} subscribers`,
    `${compact.format(Number(channel.videoCount))} videos`,
  ].filter(Boolean)

  return (
    <a
      href={`https://www.youtube.com/channel/${channel.channelId}`}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3"
    >
      <Avatar src={channel.thumbnail} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{channel.title}</p>
        <p className="text-muted-foreground">{details.join(" · ")}</p>
      </div>
      <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
    </a>
  )
}

export default async function SettingsPage() {
  const session = await auth()
  const user = session!.user!

  return (
    <div className="space-y-6 max-w-3xl w-full">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Your account and preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Google account</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Avatar src={user.image} />
          <div className="min-w-0">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-muted-foreground">{user.email}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>YouTube channel</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-12 w-full" />}>
            <YouTubeChannel userId={user.id!} />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemeSelect />
        </CardContent>
      </Card>

      <form action={signOutAction}>
        <Button type="submit" variant="destructive" className="h-10 w-full">
          <LogOut />
          Sign out
        </Button>
      </form>
    </div>
  )
}
