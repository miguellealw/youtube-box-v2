"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { AnimatedItem } from "@/components/animated-item"
import { Input } from "@/components/ui/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronDown, ChevronUp, Search, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { deleteCategory } from "@/actions/categories"
import { moveSection } from "@/actions/sections"
import { SectionDialog, type Section } from "@/components/section-dialog"
import { ConfirmDialog } from "@/components/confirm-dialog"

export type CategoryListItem = {
  id: string
  name: string
  emoji: string | null
  description: string | null
  channelCount: number
  sectionId: string | null
}

export function CategoriesList({
  items,
  sections,
}: {
  items: CategoryListItem[]
  sections: Section[]
}) {
  const [search, setSearch] = useState("")

  const [moving, startTransition] = useTransition()

  // The category stays set after closing so the text doesn't change mid-animation.
  const [deleting, setDeleting] = useState<CategoryListItem | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  function move(sectionId: string, offset: -1 | 1) {
    startTransition(async () => {
      try {
        await moveSection(sectionId, offset)
      } catch {
        toast.error("Could not move the section")
      }
    })
  }

  const filtered = search
    ? items.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    : items

  const groups = [
    ...sections.map((section) => ({
      section: section as Section | null,
      categories: filtered.filter((c) => c.sectionId === section.id),
    })),
    { section: null, categories: filtered.filter((c) => c.sectionId === null) },
  ].filter((g) => g.categories.length > 0 || (g.section && !search))

  return (
    <div className="space-y-4">
      <div className="relative md:max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search categories…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          No categories match &ldquo;{search}&rdquo;
        </p>
      ) : (
        groups.map(({ section, ...group }) => (
          <AnimatedItem key={section?.id ?? "other"}>
            <section className="space-y-2">
              {sections.length > 0 && (
                <div className="flex items-center gap-1">
                  <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {section?.name ?? "Other"}
                  </h2>
                  {section && (
                    <SectionDialog
                      section={section}
                      sections={sections}
                      categories={items}
                    />
                  )}
                  {section && !search && sections.length > 1 && (
                    <div className="ml-auto flex">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${section.name} up`}
                        disabled={moving || section.id === sections[0].id}
                        onClick={() => move(section.id, -1)}
                      >
                        <ChevronUp />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${section.name} down`}
                        disabled={
                          moving ||
                          section.id === sections[sections.length - 1].id
                        }
                        onClick={() => move(section.id, 1)}
                      >
                        <ChevronDown />
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {group.categories.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No categories in this section.
                </p>
              )}
              {/* Stays mounted so the last row can animate out. */}
              <ul
                className={group.categories.length > 0 ? "space-y-2" : "hidden"}
              >
                {group.categories.map((category) => (
                  <AnimatedItem key={category.id} name={`row-${category.id}`}>
                    <li className="flex items-center gap-4 rounded-lg border p-4">
                      <span className="text-lg leading-none shrink-0">
                        {category.emoji ?? "📁"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/categories/${category.id}`}
                          className="font-medium hover:underline"
                        >
                          {category.name}
                        </Link>
                        {category.description && (
                          <p className="text-sm text-muted-foreground truncate">
                            {category.description}
                          </p>
                        )}
                      </div>
                      <Badge variant="secondary">
                        {category.channelCount} channels
                      </Badge>
                      <Link
                        href={`/categories/${category.id}/edit`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "icon",
                        })}
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Link>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setDeleting(category)
                          setConfirmOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </li>
                  </AnimatedItem>
                ))}
              </ul>
            </section>
          </AnimatedItem>
        ))
      )}

      {deleting && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete category?"
          description={
            <>
              &ldquo;{deleting.name}&rdquo; has {deleting.channelCount}{" "}
              {deleting.channelCount === 1 ? "channel" : "channels"}. Deleting
              the category removes those assignments, but the channels stay in
              your YouTube subscriptions.
            </>
          }
          confirmLabel="Delete category"
          errorMessage="Could not delete the category"
          onConfirm={() => deleteCategory(deleting.id)}
        />
      )}
    </div>
  )
}
