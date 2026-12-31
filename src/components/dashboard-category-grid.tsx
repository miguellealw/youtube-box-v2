"use client"

import { useDeferredValue, useOptimistic, useState, useTransition } from "react"
import { ChevronLeft, ChevronRight, Pin, Search } from "lucide-react"
import { toast } from "sonner"
import { movePinnedCategory, setCategoryPinned } from "@/actions/categories"
import { AnimatedItem } from "@/components/animated-item"
import { CategoryCard } from "@/components/category-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { Category, CategoryChannel } from "@/db/schema"

type Item = {
  category: Category
  channels: CategoryChannel[]
  sectionId: string | null
}

export const GRID =
  "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3"
export const HEADING =
  "text-xs font-medium text-muted-foreground uppercase tracking-wide"

/** Splits categories into the dashboard's blocks: pinned, then each section, then the rest. */
export function groupCategories<T extends { sectionId: string | null }>(
  items: T[],
  sections: { id: string; name: string }[],
  categoryOf: (item: T) => { name: string; pinnedPosition: number | null },
) {
  const pinned = items
    .filter((item) => categoryOf(item).pinnedPosition !== null)
    .sort(
      (a, b) => categoryOf(a).pinnedPosition! - categoryOf(b).pinnedPosition!,
    )
  const others = items
    .filter((item) => categoryOf(item).pinnedPosition === null)
    .sort((a, b) => categoryOf(a).name.localeCompare(categoryOf(b).name))
  const sectioned = sections
    .map(({ id, name }) => ({
      id,
      name,
      items: others.filter((item) => item.sectionId === id),
    }))
    .filter((group) => group.items.length > 0)
  const unsectioned = others.filter((item) => item.sectionId === null)
  const groups = [
    ...sectioned,
    {
      id: "other",
      name:
        sectioned.length > 0
          ? "Other"
          : pinned.length > 0
            ? "All categories"
            : null,
      items: unsectioned,
    },
  ].filter((group) => group.items.length > 0)

  return { pinned, groups }
}

/** `items` arrive with pinned categories first, in their chosen order. */
export function DashboardCategoryGrid({
  items,
  sections,
}: {
  items: Item[]
  sections: { id: string; name: string }[]
}) {
  const [search, setSearch] = useState("")
  const [reordering, setReordering] = useState(false)
  const [pending, startTransition] = useTransition()
  const [optimisticItems, setOptimisticPinned] = useOptimistic(
    items,
    (current, { id, pinned }: { id: string; pinned: boolean }) =>
      current.map((item) =>
        item.category.id === id
          ? {
              ...item,
              category: {
                ...item.category,
                pinnedPosition: pinned ? Number.MAX_SAFE_INTEGER : null,
              },
            }
          : item,
      ),
  )

  // Optimistic updates alone don't animate; the deferred copy does.
  const listedItems = useDeferredValue(optimisticItems)
  const filtered = listedItems.filter((item) =>
    item.category.name.toLowerCase().includes(search.toLowerCase()),
  )
  const { pinned, groups } = groupCategories(
    filtered,
    sections,
    (item) => item.category,
  )
  const canReorder = !search && pinned.length > 1

  function togglePin(category: Category) {
    const next = category.pinnedPosition === null
    startTransition(async () => {
      setOptimisticPinned({ id: category.id, pinned: next })
      try {
        await setCategoryPinned(category.id, next)
      } catch {
        toast.error(
          next ? "Could not pin the category" : "Could not unpin the category",
        )
      }
    })
  }

  function move(categoryId: string, offset: -1 | 1) {
    startTransition(async () => {
      try {
        await movePinnedCategory(categoryId, offset)
      } catch {
        toast.error("Could not move the category")
      }
    })
  }

  function tile({ category, channels }: Item, index: number) {
    const isPinned = category.pinnedPosition !== null
    const moving = isPinned && reordering && canReorder
    return (
      <AnimatedItem key={category.id} name={`tile-${category.id}`}>
        <div className="group relative">
          <CategoryCard category={category} channels={channels} />
          {moving ? (
            <div className="absolute inset-0 flex items-center justify-between rounded-xl bg-background/70 px-2">
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={`Move ${category.name} earlier`}
                disabled={pending || index === 0}
                onClick={() => move(category.id, -1)}
              >
                <ChevronLeft />
              </Button>
              <span className="truncate px-1 text-xs font-medium">
                {category.name}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={`Move ${category.name} later`}
                disabled={pending || index === pinned.length - 1}
                onClick={() => move(category.id, 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => togglePin(category)}
              disabled={pending}
              aria-pressed={isPinned}
              aria-label={`${isPinned ? "Unpin" : "Pin"} ${category.name}`}
              title={isPinned ? "Unpin" : "Pin"}
              className={cn(
                "absolute right-1.5 top-1.5 rounded-md p-1 text-muted-foreground transition-opacity hover:bg-muted hover:text-foreground",
                isPinned
                  ? "text-primary"
                  : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-60",
              )}
            >
              <Pin className={cn("h-3.5 w-3.5", isPinned && "fill-current")} />
            </button>
          )}
        </div>
      </AnimatedItem>
    )
  }

  return (
    <div className="space-y-4">
      <div className="relative md:hidden">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search categories…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground py-4 text-center">
          No categories match &ldquo;{search}&rdquo;
        </p>
      )}

      {pinned.length > 0 && (
        <AnimatedItem>
          <section className="space-y-2">
            <div className="flex h-6 items-center justify-between">
              <h2 className={HEADING}>Pinned</h2>
              {canReorder && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setReordering((v) => !v)}
                >
                  {reordering ? "Done" : "Reorder"}
                </Button>
              )}
            </div>
            <div className={GRID}>{pinned.map(tile)}</div>
          </section>
        </AnimatedItem>
      )}

      {groups.map((group) => (
        <AnimatedItem key={group.id}>
          <section className="space-y-2">
            {group.name && <h2 className={HEADING}>{group.name}</h2>}
            <div className={GRID}>{group.items.map(tile)}</div>
          </section>
        </AnimatedItem>
      ))}
    </div>
  )
}
