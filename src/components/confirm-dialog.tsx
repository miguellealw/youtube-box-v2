"use client"

import { useTransition, type ReactNode } from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  dialogOverlayClassName,
  dialogPopupClassName,
} from "@/components/ui/dialog"
import { DialogPresence } from "@/hooks/use-sheet"

/** Confirmation for a destructive action. Stays open while it runs, and if it fails. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  errorMessage,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  errorMessage: string
  onConfirm: () => Promise<void>
}) {
  const [pending, startTransition] = useTransition()

  function confirm() {
    startTransition(async () => {
      try {
        await onConfirm()
        onOpenChange(false)
      } catch {
        toast.error(errorMessage)
      }
    })
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next, details) => {
        // Escape must not dismiss the dialog while the action is running.
        if (pending) details.cancel()
        else onOpenChange(next)
      }}
    >
      <AlertDialog.Portal>
        {/* forceRender: also dim the parent when nested inside another dialog */}
        <AlertDialog.Backdrop
          data-slot="dialog-overlay"
          forceRender
          className={dialogOverlayClassName}
        />
        <AlertDialog.Popup className={dialogPopupClassName}>
          <DialogPresence />
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <AlertDialog.Close
              disabled={pending}
              render={<Button variant="outline" />}
            >
              Cancel
            </AlertDialog.Close>
            {/* focusableWhenDisabled keeps focus in the dialog while pending */}
            <Button
              variant="destructive"
              className="data-disabled:opacity-50"
              disabled={pending}
              focusableWhenDisabled
              onClick={confirm}
            >
              {pending && <Loader2 className="animate-spin" />}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
