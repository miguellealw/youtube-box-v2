"use client"

import { ArrowUpDown } from "lucide-react"
import { useSavedSort, type SavedSort } from "@/hooks/use-saved-sort"

export function SavedSortMenu() {
  const [sort, setSort] = useSavedSort()

  return (
    <div className="relative ml-auto flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <ArrowUpDown className="size-3" />
      {/* Short names, so the menu fits beside three tabs on a phone. */}
      {sort === "recent" ? "Recent" : "Expiring"}
      {/* Invisible, so tapping the pill opens the native picker. 16px stops iOS zooming in. */}
      <select
        aria-label="Sort by"
        value={sort}
        onChange={(e) => setSort(e.target.value as SavedSort)}
        className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
      >
        <option value="expiring">Expiring soon</option>
        <option value="recent">Recently saved</option>
      </select>
    </div>
  )
}
