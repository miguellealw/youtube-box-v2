"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useDraggable } from "@dnd-kit/core"
import { GripVertical } from "lucide-react"
import { AssignChannelDialog } from "@/components/assign-channel-dialog"
import { ChannelInfoDialog } from "@/components/channel-info-dialog"
import { formatSubscriberCount } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Subscription } from "@/lib/youtube"
import type { Category } from "@/db/schema"

function useIsDesktopDnD() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)")
    const apply = () => setOk(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])
  return ok
}

function DraggableGrip({ subscription }: { subscription: Subscription }) {
  const isDesktop = useIsDesktopDnD()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `subscription-${subscription.channelId}`,
    data: { type: "subscription", subscription },
    disabled: !isDesktop,
  })

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={`hidden md:inline-flex shrink-0 h-9 w-9 items-center justify-center rounded-md border border-transparent text-muted-foreground hover:bg-muted hover:text-foreground cursor-grab active:cursor-grabbing touch-none ${isDragging ? "opacity-50" : ""}`}
      {...listeners}
      {...attributes}
      aria-label={`Drag ${subscription.channelName} to a category in the sidebar`}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  )
}

type ItemProps = {
  subscription: Subscription
  categories: Category[]
  assignedCategoryIds: string[]
  /** Fades in when it has just taken the place of a skeleton. */
  arrived: boolean
}

export function SubscriptionGridItem({
  subscription: sub,
  categories,
  assignedCategoryIds,
  arrived,
}: ItemProps) {
  return (
    <li
      className={cn(
        "relative flex flex-col items-center overflow-visible rounded-lg border pt-11 pb-3 px-3 gap-2 text-center",
        arrived && "animate-in fade-in-0 duration-300",
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex w-full items-start justify-end gap-2 px-1 md:justify-between [&>*]:pointer-events-auto">
        <DraggableGrip subscription={sub} />
        <AssignChannelDialog
          subscription={sub}
          categories={categories}
          assignedCategoryIds={assignedCategoryIds}
          triggerVariant="compact"
        />
      </div>
      <ChannelInfoDialog
        subscription={sub}
        categories={categories}
        assignedCategoryIds={assignedCategoryIds}
      >
        <div className="shrink-0 cursor-pointer">
          {sub.channelThumbnail ? (
            <Image
              src={sub.channelThumbnail}
              alt={sub.channelName}
              width={56}
              height={56}
              className="rounded-full hover:opacity-80 transition-opacity"
            />
          ) : (
            <div className="h-14 w-14 rounded-full bg-muted" />
          )}
        </div>
        <div className="min-w-0 w-full">
          <span className="font-medium text-sm line-clamp-2 hover:underline cursor-pointer">
            {sub.channelName}
          </span>
          {sub.subscriberCount && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatSubscriberCount(sub.subscriberCount)} subs
            </p>
          )}
        </div>
      </ChannelInfoDialog>
    </li>
  )
}

export function SubscriptionRow({
  subscription: sub,
  categories,
  assignedCategoryIds,
  arrived,
}: ItemProps) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg border p-3",
        arrived && "animate-in fade-in-0 duration-300",
      )}
    >
      <DraggableGrip subscription={sub} />
      <ChannelInfoDialog
        subscription={sub}
        categories={categories}
        assignedCategoryIds={assignedCategoryIds}
      >
        <div className="shrink-0 cursor-pointer">
          {sub.channelThumbnail ? (
            <Image
              src={sub.channelThumbnail}
              alt={sub.channelName}
              width={40}
              height={40}
              className="size-10 rounded-full hover:opacity-80 transition-opacity"
            />
          ) : (
            <div className="h-10 w-10 rounded-full bg-muted" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-medium text-sm truncate hover:underline block cursor-pointer">
            {sub.channelName}
          </span>
          {sub.subscriberCount && (
            <p className="text-xs text-muted-foreground">
              {formatSubscriberCount(sub.subscriberCount)} subscribers
            </p>
          )}
        </div>
      </ChannelInfoDialog>
      <AssignChannelDialog
        subscription={sub}
        categories={categories}
        assignedCategoryIds={assignedCategoryIds}
      />
    </li>
  )
}
