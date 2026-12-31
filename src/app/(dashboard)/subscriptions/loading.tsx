import { ChannelSkeletonStacked } from "@/components/subscription-skeletons"
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div data-route-loading className="space-y-6 max-w-4xl md:max-w-none">
      <div>
        <h1 className="text-2xl font-bold">Subscriptions</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Browse your YouTube subscriptions and add them to categories.
        </p>
      </div>
      <div>
        {/* The search and layout toolbar */}
        <div className="-mx-4 px-4 pb-3 pt-4 md:-mx-6 md:px-6 md:pt-5 mb-4 border-b border-border/80">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Skeleton className="h-8 w-full rounded-lg sm:max-w-sm" />
            <Skeleton className="h-[34px] w-[62px] rounded-lg" />
          </div>
          <Skeleton className="mt-3 hidden h-4 w-80 md:block" />
        </div>
        <ul className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <ChannelSkeletonStacked key={i} />
          ))}
        </ul>
      </div>
    </div>
  )
}
