import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div data-route-loading className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">Saved for later</h1>
        <Skeleton className="mt-1.5 h-5 w-full max-w-sm" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-[26px] w-16 rounded-full" />
        <Skeleton className="h-[26px] w-20 rounded-full" />
      </div>
      {/* The paste-a-link form */}
      <div className="flex gap-2">
        <Skeleton className="h-8 flex-1 rounded-lg" />
        <Skeleton className="h-8 w-14 rounded-lg" />
      </div>
      {/* The sort menu */}
      <div className="flex justify-end">
        <Skeleton className="h-8 w-44 rounded-lg" />
      </div>
      <ul className="-mx-2 divide-y divide-border/50">
        {Array.from({ length: 5 }).map((_, i) => (
          <li key={i} className="flex gap-3 p-2 sm:gap-4">
            <Skeleton className="aspect-video w-32 shrink-0 self-start rounded-lg sm:w-44" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <Skeleton className="size-7 shrink-0" />
          </li>
        ))}
      </ul>
    </div>
  )
}
