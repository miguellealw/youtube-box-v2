"use client"

import { useState, useTransition } from "react"
import { Loader2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { deleteSection, saveSection } from "@/actions/sections"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export type Section = { id: string; name: string }

export function SectionDialog({
  section,
  sections,
  categories,
  open: controlledOpen,
  onOpenChange,
}: {
  /** Omit to create a new section */
  section?: Section
  sections: Section[]
  categories: {
    id: string
    name: string
    emoji: string | null
    sectionId: string | null
  }[]
  /** Pass both to open the dialog from elsewhere. No trigger button is rendered then. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [ownOpen, setOwnOpen] = useState(false)
  const controlled = controlledOpen !== undefined
  const open = controlledOpen ?? ownOpen
  const setOpen = onOpenChange ?? setOwnOpen
  const [name, setName] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [pending, startTransition] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(section?.name ?? "")
      setSelected(
        new Set(
          categories
            .filter((c) => section && c.sectionId === section.id)
            .map((c) => c.id),
        ),
      )
    }
    setOpen(next)
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  function run(action: () => Promise<void>, errorMessage: string) {
    startTransition(async () => {
      try {
        await action()
        setOpen(false)
      } catch {
        toast.error(errorMessage)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!controlled && section && (
        <DialogTrigger
          className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        >
          <Pencil className="h-3.5 w-3.5" />
          <span className="sr-only">Edit section {section.name}</span>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{section ? "Edit section" : "New section"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            run(
              () =>
                saveSection({
                  id: section?.id,
                  name,
                  categoryIds: [...selected],
                }),
              "Could not save the section",
            )
          }}
        >
          <Input
            aria-label="Section name"
            placeholder="Section name, e.g. Computers"
            value={name}
            maxLength={50}
            onChange={(e) => setName(e.target.value)}
          />
          <ul className="max-h-[min(45vh,20rem)] overflow-y-auto">
            {categories.map((category) => {
              const other =
                category.sectionId !== section?.id
                  ? sections.find((s) => s.id === category.sectionId)
                  : undefined
              return (
                <li key={category.id}>
                  <label className="flex items-center gap-3 rounded-md px-2 py-2 cursor-pointer hover:bg-muted">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={selected.has(category.id)}
                      onChange={() => toggle(category.id)}
                    />
                    <span className="leading-none">
                      {category.emoji ?? "📁"}
                    </span>
                    <span className="flex-1 min-w-0 truncate">
                      {category.name}
                    </span>
                    {other && (
                      <span className="text-xs text-muted-foreground truncate">
                        in {other.name}
                      </span>
                    )}
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center justify-between gap-2">
            {section ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                disabled={pending}
                onClick={() => setConfirmOpen(true)}
              >
                Delete section
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pending || !name.trim()}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </Button>
          </div>
        </form>
        {/* Inside DialogContent so Base UI treats it as a nested dialog */}
        {section && (
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="Delete section?"
            description={
              <>
                &ldquo;{section.name}&rdquo; will be deleted. The categories in
                it are kept.
              </>
            }
            confirmLabel="Delete section"
            errorMessage="Could not delete the section"
            onConfirm={async () => {
              await deleteSection(section.id)
              setOpen(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
