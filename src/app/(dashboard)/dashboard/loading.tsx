"use client"

import Link from "next/link"
import { Plus } from "lucide-react"
import { CategoryCardSkeleton } from "@/components/category-card"
import {
  GRID,
  HEADING,
  groupCategories,
} from "@/components/dashboard-category-grid"
import { useShellData } from "@/components/shell-data"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { SidebarCategory } from "@/components/sidebar"

export default function Loading() {
  const { categories, sections, hasProgress } = useShellData()
  const { pinned, groups } = groupCategories(categories, sections, (c) => c)
  const tile = (category: SidebarCategory) => (
    <CategoryCardSkeleton key={category.id} category={category} />
  )

  return (
    <div data-route-loading className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Dashboard
          </h1>
          <p className="hidden md:block text-muted-foreground text-sm mt-1.5 max-w-prose">
            Your subscription categories at a glance.
          </p>
        </div>
        <Link href="/categories/new" className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          New Category
        </Link>
      </div>

      {hasProgress && (
        <section className="space-y-2">
          <h2 className={HEADING}>Continue watching</h2>
          <div className="flex gap-3 overflow-hidden pb-2 -mx-1 px-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="w-56 flex-none overflow-hidden rounded-xl border"
              >
                <Skeleton className="aspect-video w-full rounded-none" />
                {/* As tall as a card's title, channel and date */}
                <div className="h-[6.75rem] space-y-2 p-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-full rounded-lg md:hidden" />
          {pinned.length > 0 && (
            <section className="space-y-2">
              <div className="flex h-6 items-center">
                <h2 className={HEADING}>Pinned</h2>
              </div>
              <div className={GRID}>{pinned.map(tile)}</div>
            </section>
          )}
          {groups.map((group) => (
            <section key={group.id} className="space-y-2">
              {group.name && <h2 className={HEADING}>{group.name}</h2>}
              <div className={GRID}>{group.items.map(tile)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
