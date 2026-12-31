import { ViewTransition } from "react"
import Link from "next/link"
import Image from "next/image"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Category, CategoryChannel } from "@/db/schema"

export function CategoryCard({
  category,
  channels,
}: {
  category: Category
  channels: CategoryChannel[]
}) {
  const preview = channels.slice(0, 4)

  return (
    <Link
      href={`/categories/${category.id}`}
      title={category.description ?? undefined}
    >
      <Card className="h-full cursor-pointer gap-2 px-3 py-3 transition-all hover:shadow-md hover:ring-primary/20">
        <div className="flex items-center gap-2 pr-6">
          <ViewTransition
            name={`category-emoji-${category.id}`}
            share="morph"
            default="none"
          >
            <span className="text-base leading-none shrink-0">
              {category.emoji ?? "📁"}
            </span>
          </ViewTransition>
          <ViewTransition
            name={`category-name-${category.id}`}
            share="morph"
            default="none"
          >
            <span className="truncate text-sm font-medium">
              {category.name}
            </span>
          </ViewTransition>
        </div>
        <div className="flex h-6 items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">
            {channels.length} channel{channels.length !== 1 ? "s" : ""}
          </span>
          <div className="flex shrink-0 -space-x-1.5">
            {preview.map((ch) =>
              ch.channelThumbnail ? (
                <Image
                  key={ch.channelId}
                  src={ch.channelThumbnail}
                  alt=""
                  width={24}
                  height={24}
                  className="size-6 rounded-full ring-2 ring-card"
                />
              ) : (
                <div
                  key={ch.channelId}
                  className="size-6 rounded-full bg-muted ring-2 ring-card"
                />
              ),
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}

/** The card before its channels have loaded. The names let the category header morph into it. */
export function CategoryCardSkeleton({
  category,
}: {
  category: { id: string; name: string; emoji: string | null }
}) {
  return (
    <Card className="h-full gap-2 px-3 py-3">
      <div className="flex items-center gap-2 pr-6">
        <ViewTransition
          name={`category-emoji-${category.id}`}
          share="morph"
          default="none"
        >
          <span className="text-base leading-none shrink-0">
            {category.emoji ?? "📁"}
          </span>
        </ViewTransition>
        <ViewTransition
          name={`category-name-${category.id}`}
          share="morph"
          default="none"
        >
          <span className="truncate text-sm font-medium">{category.name}</span>
        </ViewTransition>
      </div>
      <div className="flex h-6 items-center justify-between gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="size-6 rounded-full" />
      </div>
    </Card>
  )
}
