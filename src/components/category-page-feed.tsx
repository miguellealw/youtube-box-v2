"use client"

import { useDeferredValue, useEffect, useState } from "react"
import Image from "next/image"
import { AnimatedItem } from "@/components/animated-item"
import { CategoryFeed } from "@/components/category-feed"
import { AddChannelsDialog } from "@/components/add-channels-dialog"
import { cn } from "@/lib/utils"
import type { CategoryChannel } from "@/db/schema"
import { X, Pencil, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { removeChannel, restoreChannel } from "@/actions/channels"
import { undoToast } from "@/lib/undo-toast"

export function CategoryPageFeed({
  categoryId,
  initialAssignedIds,
  channels: initialChannels,
}: {
  categoryId: string
  initialAssignedIds: string[]
  channels: CategoryChannel[]
}) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeChannelIds, setActiveChannelIds] = useState<string[] | null>(
    null,
  )
  const [localChannels, setLocalChannels] =
    useState<CategoryChannel[]>(initialChannels)
  const [isEditMode, setIsEditMode] = useState(false)
  const [removingChannelId, setRemovingChannelId] = useState<string | null>(
    null,
  )

  useEffect(() => {
    setActiveChannelIds(null)
    setIsEditMode(false)
  }, [refreshKey])

  useEffect(() => {
    setLocalChannels(initialChannels)
  }, [initialChannels])

  const toggleChannelFilter = (channelId: string) => {
    setActiveChannelIds((prev) => {
      if (prev === null) return [channelId]
      const next = prev.includes(channelId)
        ? prev.filter((id) => id !== channelId)
        : [...prev, channelId]
      return next.length === 0 ? null : next
    })
  }

  async function handleRemove(ch: CategoryChannel) {
    if (removingChannelId) return
    setRemovingChannelId(ch.channelId)
    try {
      const result = await removeChannel(ch.channelId, categoryId)
      if (result.success) {
        setLocalChannels((prev) =>
          prev.filter((c) => c.channelId !== ch.channelId),
        )
        setActiveChannelIds((prev) => {
          if (prev === null) return null
          const next = prev.filter((id) => id !== ch.channelId)
          return next.length === 0 ? null : next
        })
        const { removed } = result
        if (removed) {
          const index = localChannels.findIndex(
            (c) => c.channelId === ch.channelId,
          )
          undoToast(
            `Removed ${ch.channelName}`,
            async () => {
              await restoreChannel(categoryId, removed)
              setLocalChannels((prev) =>
                prev.some((c) => c.channelId === removed.channelId)
                  ? prev
                  : prev.toSpliced(index, 0, removed),
              )
              setRefreshKey((k) => k + 1)
            },
            `Could not restore ${ch.channelName}`,
          )
        }
        setRefreshKey((k) => k + 1)
      } else {
        toast.error(`Could not remove ${ch.channelName}`)
      }
    } catch {
      toast.error(`Could not remove ${ch.channelName}`)
    } finally {
      setRemovingChannelId(null)
    }
  }

  // At most three mobile rows, filled in order so the wrapped layout keeps the same sequence.
  // Deferred so that pills animate when one is removed or restored.
  const listedChannels = useDeferredValue(localChannels)
  const rowCount = Math.min(3, Math.ceil(listedChannels.length / 3))
  const rowSize = Math.ceil(listedChannels.length / rowCount)
  const channelRows = Array.from({ length: rowCount }, (_, i) =>
    listedChannels.slice(i * rowSize, (i + 1) * rowSize),
  )

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-10">
        {/* Up to three rows that swipe together on mobile; edit mode and desktop wrap with the buttons. */}
        <div
          className={cn(
            "contents",
            !isEditMode &&
              localChannels.length > 0 &&
              "max-md:flex max-md:flex-col max-md:min-w-0 max-md:grow max-md:basis-full max-md:gap-2 max-md:overflow-x-auto max-md:-mx-4 max-md:px-4 max-md:py-1 max-md:[scrollbar-width:none]",
          )}
        >
          {channelRows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="contents max-md:flex max-md:w-max max-md:gap-2"
            >
              {row.map((ch) => {
                const isRemoving = removingChannelId === ch.channelId

                if (isEditMode) {
                  return (
                    <AnimatedItem
                      key={ch.channelId}
                      name={`pill-${ch.channelId}`}
                    >
                      <span className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
                        {ch.channelThumbnail && (
                          <Image
                            src={ch.channelThumbnail}
                            alt=""
                            width={16}
                            height={16}
                            className="rounded-full"
                          />
                        )}
                        {ch.channelName}
                        <button
                          type="button"
                          aria-label={`Remove ${ch.channelName}`}
                          disabled={!!removingChannelId}
                          onClick={() => handleRemove(ch)}
                          className={cn(
                            "ml-0.5 rounded-full p-0.5 transition-colors",
                            "hover:bg-destructive/15 hover:text-destructive",
                            "disabled:opacity-50 disabled:pointer-events-none",
                          )}
                        >
                          {isRemoving ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <X className="h-3 w-3" />
                          )}
                        </button>
                      </span>
                    </AnimatedItem>
                  )
                }

                const isFiltering = activeChannelIds !== null
                const isSelected =
                  !isFiltering ||
                  (activeChannelIds?.includes(ch.channelId) ?? false)
                return (
                  <AnimatedItem
                    key={ch.channelId}
                    name={`pill-${ch.channelId}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleChannelFilter(ch.channelId)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs transition-colors",
                        isFiltering && !isSelected && "opacity-45",
                        isFiltering &&
                          isSelected &&
                          "border-primary bg-primary/10 ring-1 ring-primary/25",
                      )}
                    >
                      {ch.channelThumbnail && (
                        <Image
                          src={ch.channelThumbnail}
                          alt=""
                          width={16}
                          height={16}
                          className="rounded-full"
                        />
                      )}
                      {ch.channelName}
                    </button>
                  </AnimatedItem>
                )
              })}
            </div>
          ))}
        </div>

        {localChannels.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setIsEditMode((v) => {
                if (!v) setActiveChannelIds(null)
                return !v
              })
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              isEditMode
                ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/25"
                : "border-dashed text-muted-foreground hover:border-foreground/50 hover:text-foreground",
            )}
          >
            {isEditMode ? (
              <>
                <X className="h-3.5 w-3.5" />
                Done
              </>
            ) : (
              <>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </>
            )}
          </button>
        )}

        {!isEditMode && (
          <AddChannelsDialog
            categoryId={categoryId}
            initialAssignedIds={initialAssignedIds}
            onChannelChange={() => setRefreshKey((k) => k + 1)}
          />
        )}
      </div>
      <CategoryFeed
        categoryId={categoryId}
        refreshKey={refreshKey}
        activeChannelIds={activeChannelIds}
        channelThumbnails={
          new Map(
            localChannels.map((ch) => [ch.channelId, ch.channelThumbnail]),
          )
        }
      />
    </>
  )
}
