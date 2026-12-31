"use client"

import { Bookmark } from "lucide-react"
import { usePop } from "@/hooks/use-pop"
import { cn } from "@/lib/utils"

export function SaveButton({
  isSaved,
  onToggle,
  className,
}: {
  isSaved: boolean
  onToggle: () => void
  className?: string
}) {
  const { pop, iconProps } = usePop()

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        pop()
        onToggle()
      }}
      aria-label={isSaved ? "Remove from saved" : "Save for later"}
      className={cn(
        "absolute right-1.5 rounded-full bg-black/60 p-1 text-white transition-opacity",
        isSaved
          ? "opacity-100"
          : "opacity-0 group-hover:opacity-80 hover:!opacity-100 focus-visible:opacity-100 max-sm:opacity-70",
        className,
      )}
    >
      <Bookmark
        {...iconProps}
        className={cn("h-4 w-4", isSaved && "fill-white", iconProps.className)}
      />
    </button>
  )
}
