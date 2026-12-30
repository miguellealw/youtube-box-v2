"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import { ChevronDown, FolderPlus, Plus, Tag } from "lucide-react"
import { SectionDialog, type Section } from "@/components/section-dialog"
import { buttonVariants } from "@/components/ui/button"

const itemClassName =
  "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm outline-none select-none data-highlighted:bg-muted"

export function AddMenu({
  sections,
  categories,
}: {
  sections: Section[]
  categories: React.ComponentProps<typeof SectionDialog>["categories"]
}) {
  const [sectionOpen, setSectionOpen] = useState(false)
  // Changes on each opening, so the form starts empty.
  const [dialogKey, setDialogKey] = useState(0)

  return (
    <>
      <Menu.Root>
        <Menu.Trigger className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          Add
          <ChevronDown className="h-4 w-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={6} className="z-50">
            <Menu.Popup className="min-w-44 origin-(--transform-origin) rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
              <Menu.LinkItem
                closeOnClick
                render={<Link href="/categories/new" />}
                className={itemClassName}
              >
                <Tag className="h-4 w-4" />
                New category
              </Menu.LinkItem>
              {/* Sections aren't shown until there's a category to put in one. */}
              {categories.length > 0 && (
                <Menu.Item
                  className={itemClassName}
                  onClick={() => {
                    setDialogKey((key) => key + 1)
                    setSectionOpen(true)
                  }}
                >
                  <FolderPlus className="h-4 w-4" />
                  New section
                </Menu.Item>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <SectionDialog
        key={dialogKey}
        open={sectionOpen}
        onOpenChange={setSectionOpen}
        sections={sections}
        categories={categories}
      />
    </>
  )
}
