"use client"

import { useOptimistic, useTransition } from "react"
import { Switch } from "@base-ui/react/switch"
import { toast } from "sonner"
import { setShowArchived } from "@/actions/settings"

export function ShowArchivedSwitch({ checked }: { checked: boolean }) {
  const [pending, startTransition] = useTransition()
  const [optimisticChecked, setOptimisticChecked] = useOptimistic(checked)

  function toggle(next: boolean) {
    startTransition(async () => {
      setOptimisticChecked(next)
      try {
        await setShowArchived(next)
      } catch {
        toast.error("Could not save the setting")
      }
    })
  }

  return (
    <label className="flex items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block font-medium">Show archived videos</span>
        <span className="block text-muted-foreground">
          Videos are still archived while this is off.
        </span>
      </span>
      <Switch.Root
        checked={optimisticChecked}
        onCheckedChange={toggle}
        disabled={pending}
        className="flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full bg-input p-0.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-primary"
      >
        <Switch.Thumb className="size-5 rounded-full bg-background shadow-sm transition-transform data-checked:translate-x-4" />
      </Switch.Root>
    </label>
  )
}
