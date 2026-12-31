"use client"

import { ViewTransition } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Pencil } from "lucide-react"
import { CategoryBackButton } from "@/components/category-back-button"
import { VideoSkeleton } from "@/components/category-feed"
import { useShellData } from "@/components/shell-data"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const category = useShellData().categories.find((c) => c.id === categoryId)

  return (
    <div data-route-loading>
      <div className="vt-sticky-bar sticky top-12 md:top-0 z-20 transition-[top] duration-200 max-md:group-data-[header-hidden]/scroll:top-0 -mx-4 -mt-4 px-4 md:-mx-7 md:-mt-7 md:px-7 py-2 bg-background/95 backdrop-blur-md border-b border-border/80">
        <CategoryBackButton />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 mt-4">
        <div>
          {/* The real emoji and name, so the morph from the dashboard has somewhere to land. */}
          <div className="flex items-center gap-3">
            {category ? (
              <>
                <ViewTransition
                  name={`category-emoji-${category.id}`}
                  share="morph"
                  default="none"
                >
                  <span className="text-2xl leading-none shrink-0">
                    {category.emoji ?? "📁"}
                  </span>
                </ViewTransition>
                <ViewTransition
                  name={`category-name-${category.id}`}
                  share="morph"
                  default="none"
                >
                  <h1 className="text-2xl font-bold">{category.name}</h1>
                </ViewTransition>
              </>
            ) : (
              <Skeleton className="h-8 w-48" />
            )}
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          {category?.description && (
            <p className="text-muted-foreground text-sm mt-1">
              {category.description}
            </p>
          )}
        </div>
        <Link
          href={`/categories/${categoryId}/edit`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <Pencil className="h-4 w-4 mr-2" />
          Edit
        </Link>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-center gap-2 mb-10">
          {["w-28", "w-24", "w-32", "w-16", "w-28"].map((width, i) => (
            <Skeleton key={i} className={`h-[26px] rounded-full ${width}`} />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <VideoSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  )
}
