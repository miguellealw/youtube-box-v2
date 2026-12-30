import { CategoryBackButton } from "@/components/category-back-button"
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div data-route-loading className="max-w-md space-y-6">
      <div>
        <div className="mb-2">
          <CategoryBackButton />
        </div>
        <h1 className="text-2xl font-bold">Edit Category</h1>
      </div>
      <div className="space-y-5">
        {["w-12", "w-36"].map((width) => (
          <div key={width} className="space-y-2">
            <Skeleton className={`h-3.5 ${width}`} />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        ))}
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-[7.5rem] w-full" />
        </div>
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>
    </div>
  )
}
