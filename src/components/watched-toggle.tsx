"use client"

import { CheckCircle2, Circle } from "lucide-react"
import { usePop } from "@/hooks/use-pop"
import { cn } from "@/lib/utils"

/** The corner button on a card. Sits inside the card's link, so it stops the click. */
export function WatchedToggle({
  isWatched,
  isPending,
  onToggle,
}: {
  isWatched: boolean
  isPending: boolean
  onToggle?: () => void
}) {
  const { pop, iconProps } = usePop()

  function handleToggleWatched(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!isPending) pop()
    onToggle?.()
  }

  return (
    <button
      type="button"
      onClick={handleToggleWatched}
      aria-disabled={isPending}
      aria-label={isWatched ? "Mark as unwatched" : "Mark as watched"}
      className={cn(
        "absolute top-1.5 left-1.5 rounded-full transition-all duration-150",
        "text-white drop-shadow-sm flex items-center gap-1",
        "max-sm:bg-black/40 max-sm:p-1",
        isWatched
          ? "opacity-100 max-sm:pr-2"
          : "opacity-0 group-hover:opacity-80 hover:!opacity-100 max-sm:opacity-70",
      )}
    >
      {isWatched ? (
        <CheckCircle2
          {...iconProps}
          className={cn(
            "h-5 w-5 fill-white text-black/60",
            iconProps.className,
          )}
        />
      ) : (
        <Circle {...iconProps} className={cn("h-5 w-5", iconProps.className)} />
      )}
      {isWatched && (
        <span className="inline text-xs font-medium leading-none">Watched</span>
      )}
    </button>
  )
}
