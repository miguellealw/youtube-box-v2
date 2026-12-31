import { Skeleton } from "@/components/ui/skeleton"

export function ChannelSkeletonStacked() {
  return (
    <li className="flex items-center gap-3 rounded-lg border p-3">
      <Skeleton className="hidden md:block h-9 w-9 rounded-md shrink-0" />
      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-7 w-20 rounded-md" />
    </li>
  )
}

export function ChannelSkeletonGrid() {
  return (
    <li className="flex flex-col items-center rounded-lg border p-4 pt-9 gap-3">
      <Skeleton className="h-14 w-14 rounded-full shrink-0" />
      <div className="w-full space-y-2 flex flex-col items-center">
        <Skeleton className="h-4 w-3/4 max-w-[9rem]" />
        <Skeleton className="h-3 w-12" />
      </div>
      <Skeleton className="h-8 w-full max-w-[7rem] rounded-md" />
    </li>
  )
}
