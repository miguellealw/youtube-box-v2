"use client"

import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { AddMenu } from "@/components/add-menu"
import { useShellData } from "@/components/shell-data"
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  const { categories, sections } = useShellData()
  const groups = [
    ...sections.map((s) => ({
      id: s.id,
      name: s.name,
      categories: categories.filter((c) => c.sectionId === s.id),
    })),
    {
      id: "other",
      name: "Other",
      categories: categories.filter((c) => c.sectionId === null),
    },
  ].filter((g) => g.categories.length > 0 || g.id !== "other")

  return (
    <div data-route-loading className="space-y-6 max-w-3xl w-full">
      <Link
        href="/settings"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Back to settings
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Organize your subscriptions into custom categories.
          </p>
        </div>
        <AddMenu sections={sections} categories={categories} />
      </div>

      {categories.length > 0 && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-full rounded-lg md:max-w-sm" />
          {groups.map((group) => (
            <section key={group.id} className="space-y-2">
              {sections.length > 0 && (
                <div className="flex min-h-7 items-center">
                  <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {group.name}
                  </h2>
                </div>
              )}
              <ul className="space-y-2">
                {group.categories.map((category) => (
                  <li
                    key={category.id}
                    className="flex items-center gap-4 rounded-lg border p-4"
                  >
                    <span className="text-lg leading-none shrink-0">
                      {category.emoji ?? "📁"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{category.name}</p>
                      {category.description && (
                        <p className="text-sm text-muted-foreground truncate">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-8 w-20" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
