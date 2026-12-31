"use client"

import { LayoutGrid, LayoutList } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { SubsLayout } from "@/hooks/use-subscriptions-layout"

export function LayoutToggle({
  layout,
  onChange,
}: {
  layout: SubsLayout
  onChange: (layout: SubsLayout) => void
}) {
  return (
    <div
      className="inline-flex rounded-lg border bg-muted/30 p-0.5 self-start sm:self-auto"
      role="group"
      aria-label="Subscription layout"
    >
      <Button
        type="button"
        size="icon-sm"
        variant={layout === "stacked" ? "secondary" : "ghost"}
        className={layout === "stacked" ? "shadow-none" : undefined}
        onClick={() => onChange("stacked")}
        aria-pressed={layout === "stacked"}
        aria-label="Stacked list"
      >
        <LayoutList className="size-4" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant={layout === "grid" ? "secondary" : "ghost"}
        className={layout === "grid" ? "shadow-none" : undefined}
        onClick={() => onChange("grid")}
        aria-pressed={layout === "grid"}
        aria-label="Grid"
      >
        <LayoutGrid className="size-4" />
      </Button>
    </div>
  )
}
