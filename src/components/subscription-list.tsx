"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { ReauthNotice } from "@/components/reauth-notice"
import {
  SubscriptionGridItem,
  SubscriptionRow,
} from "@/components/subscription-item"
import { LayoutToggle } from "@/components/subscription-layout-toggle"
import {
  ChannelSkeletonGrid,
  ChannelSkeletonStacked,
} from "@/components/subscription-skeletons"
import { useSubscriptions } from "@/hooks/use-subscriptions"
import { useSubscriptionsLayout } from "@/hooks/use-subscriptions-layout"
import { cn } from "@/lib/utils"
import type { Category } from "@/db/schema"

export function SubscriptionList({
  categories,
  assignedMap,
}: {
  categories: Category[]
  assignedMap: Record<string, string[]>
}) {
  const [search, setSearch] = useState("")
  const [layout, setLayout] = useSubscriptionsLayout()
  const {
    items,
    nextPageToken,
    initialLoading,
    loadingMore,
    fetchingAll,
    error,
    arrivedIds,
    clearArrived,
    sentinelRef,
  } = useSubscriptions(search)

  const filtered = items.filter((s) =>
    s.channelName.toLowerCase().includes(search.toLowerCase()),
  )

  if (error) {
    if (error === "reauth_required") return <ReauthNotice />
    return <p className="text-sm text-destructive">{error}</p>
  }

  const ChannelSkeletonCmp =
    layout === "grid" ? ChannelSkeletonGrid : ChannelSkeletonStacked
  const listClass =
    layout === "grid"
      ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
      : "flex flex-col gap-2"

  const Item = layout === "grid" ? SubscriptionGridItem : SubscriptionRow

  return (
    <div>
      <div
        className={cn(
          "sticky top-12 md:top-0 z-30 transition-[top] duration-200 max-md:group-data-[header-hidden]/scroll:top-0 -mx-4 px-4 pb-3 pt-4 md:-mx-6 md:px-6 md:pt-5",
          "mb-4 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80",
          "border-b border-border/80",
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <Input
            placeholder="Search subscriptions…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              clearArrived()
            }}
            className="w-full sm:max-w-sm"
          />
          <LayoutToggle layout={layout} onChange={setLayout} />
        </div>

        <p className="hidden md:block text-xs text-muted-foreground mt-3">
          Drag the handle next to a channel onto a category in the sidebar.
        </p>

        {fetchingAll && (
          <span className="text-xs text-muted-foreground animate-pulse mt-1 block">
            Loading all subscriptions…
          </span>
        )}
      </div>

      <ul className={listClass}>
        {initialLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <ChannelSkeletonCmp key={i} />
            ))
          : filtered.map((sub) => (
              <Item
                key={sub.channelId}
                subscription={sub}
                categories={categories}
                assignedCategoryIds={assignedMap[sub.channelId] ?? []}
                arrived={arrivedIds.has(sub.channelId)}
              />
            ))}

        {!initialLoading && search === "" && filtered.length === 0 && (
          <li className="text-sm text-muted-foreground py-4 text-center col-span-full">
            No subscriptions found.
          </li>
        )}

        {/* Loading skeletons for next page */}
        {loadingMore &&
          Array.from({ length: 4 }).map((_, i) => (
            <ChannelSkeletonCmp key={`more-${i}`} />
          ))}
      </ul>

      {/* Sentinel — observed to trigger next-page load */}
      <div ref={sentinelRef} className="h-1" aria-hidden />

      {!initialLoading && !nextPageToken && items.length > 0 && (
        <p className="text-center text-xs text-muted-foreground pt-2 pb-4">
          All {items.length} subscriptions loaded
        </p>
      )}
    </div>
  )
}
