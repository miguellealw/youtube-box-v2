import Image from "next/image"
import { Check, Loader2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatSubscriberCount } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Subscription } from "@/lib/youtube"

export function ChannelSkeleton() {
  return (
    <li className="flex items-center gap-3 rounded-lg border p-3">
      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-8 w-16 rounded-md" />
    </li>
  )
}

export function AddChannelRow({
  subscription: sub,
  isAdded,
  isPending,
  disabled,
  arrived,
  onToggle,
}: {
  subscription: Subscription
  isAdded: boolean
  isPending: boolean
  disabled: boolean
  /** Fades in when it has just taken the place of a skeleton. */
  arrived: boolean
  onToggle: () => void
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-lg border p-3",
        arrived && "animate-in fade-in-0 duration-300",
      )}
    >
      {sub.channelThumbnail ? (
        <Image
          src={sub.channelThumbnail}
          alt={sub.channelName}
          width={40}
          height={40}
          className="rounded-full shrink-0"
        />
      ) : (
        <div className="h-10 w-10 rounded-full bg-muted shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{sub.channelName}</p>
        {sub.subscriberCount && (
          <p className="text-xs text-muted-foreground">
            {formatSubscriberCount(sub.subscriberCount)} subscribers
          </p>
        )}
      </div>
      <Button
        variant={isAdded ? "secondary" : "outline"}
        size="sm"
        className="shrink-0 gap-1.5"
        onClick={onToggle}
        disabled={disabled}
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isAdded ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Plus className="h-3.5 w-3.5" />
        )}
        {isAdded ? "Added" : "Add"}
      </Button>
    </li>
  )
}
