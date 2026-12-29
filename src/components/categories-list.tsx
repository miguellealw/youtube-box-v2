"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronDown, ChevronUp, Search, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { deleteCategory } from "@/actions/categories"
import { moveSection } from "@/actions/sections"
import { SectionDialog, type Section } from "@/components/section-dialog"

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
      <div className="relative md:hidden">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search categories…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="flex justify-end">
        <SectionDialog sections={sections} categories={items} />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          No categories match &ldquo;{search}&rdquo;
        </p>
      ) : (
        groups.map(({ section, ...group }) => (
          <section key={section?.id ?? "other"} className="space-y-2">
            {sections.length > 0 && (
              <div className="flex items-center gap-1">
                <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {section?.name ?? "Other"}
                </h2>
                {section && (
                  <SectionDialog section={section} sections={sections} categories={items} />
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
                      disabled={moving || section.id === sections[sections.length - 1].id}
                      onClick={() => move(section.id, 1)}
                    >
                      <ChevronDown />
                    </Button>
                  </div>
                )}
              </div>
            )}
            {group.categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories in this section.</p>
            ) : (
              <ul className="space-y-2">
              {group.categories.map((category) => {
                const deleteAction = deleteCategory.bind(null, category.id)
                return (
                  <li
                    key={category.id}
                    className="flex items-center gap-4 rounded-lg border p-4"
                  >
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
                    <Badge variant="secondary">{category.channelCount} channels</Badge>
                    <Link
                      href={`/categories/${category.id}/edit`}
                      className={buttonVariants({ variant: "ghost", size: "icon" })}
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Link>
                    <form action={deleteAction}>
                      <Button
                        variant="ghost"
                        size="icon"
                        type="submit"
                        className={cn("text-destructive hover:text-destructive")}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </form>
                  </li>
                )
              })}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  )
}
