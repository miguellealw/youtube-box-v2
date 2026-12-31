import { startTransition } from "react"
import { toast } from "sonner"

/** For removals that happen right away: the toast offers to put the item back. */
export function undoToast(
  message: string,
  undo: () => Promise<void>,
  errorMessage: string,
) {
  toast.success(message, {
    duration: 8000,
    action: {
      label: "Undo",
      onClick: () =>
        startTransition(async () => {
          try {
            await undo()
          } catch {
            toast.error(errorMessage)
          }
        }),
    },
  })
}
