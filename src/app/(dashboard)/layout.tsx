import Link from "next/link"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { DashboardLayoutClient } from "@/components/dashboard-layout-client"
import { VideoProgressProvider } from "@/components/video-progress"
import { db } from "@/db"
import { categories, watchProgress } from "@/db/schema"
import { eq } from "drizzle-orm"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/")
  const userId = session.user!.id!

  const categoryRows = await db
    .select({
      id: categories.id,
      name: categories.name,
      emoji: categories.emoji,
      pinnedPosition: categories.pinnedPosition,
    })
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(categories.pinnedPosition, categories.name)

  const progressRows = await db
    .select({
      videoId: watchProgress.videoId,
      position: watchProgress.positionSeconds,
      duration: watchProgress.durationSeconds,
    })
    .from(watchProgress)
    .where(eq(watchProgress.userId, userId))

  const header = (
    <header className="sticky top-0 z-10 flex shrink-0 items-center border-b border-border/80 bg-background/80 px-4 py-3 backdrop-blur-md md:hidden supports-[backdrop-filter]:bg-background/70">
      <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-base tracking-tight">
        <img src="/logo.svg" alt="" className="size-6" />
        YouTube Box
      </Link>
    </header>
  )

  return (
    <VideoProgressProvider
      entries={progressRows.map((r) => [r.videoId, r.position / r.duration])}
    >
      <DashboardLayoutClient
        categories={categoryRows}
        user={{ name: session.user?.name, email: session.user?.email, image: session.user?.image }}
        header={header}
      >
        {children}
      </DashboardLayoutClient>
    </VideoProgressProvider>
  )
}
