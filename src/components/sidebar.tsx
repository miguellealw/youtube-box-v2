"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useTransition } from "react"
import {
  Bookmark,
  LayoutDashboard,
  Pin,
  Plus,
  Settings,
  Tv,
  Search,
} from "lucide-react"
import { useDroppable } from "@dnd-kit/core"
import { toast } from "sonner"
import { setCategoryPinned } from "@/actions/categories"
import { AnimatedItem } from "@/components/animated-item"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"

export type SidebarCategory = {
  id: string
  name: string
  emoji: string | null
  description: string | null
  pinnedPosition: number | null
  sectionId: string | null
}

export type SidebarSection = { id: string; name: string }

export type SidebarUser = {
  name?: string | null
  email?: string | null
  image?: string | null
}

const primaryNav = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/subscriptions", label: "Subscriptions", icon: Tv },
  { href: "/saved", label: "Saved for later", icon: Bookmark },
] as const

function CategoryNavRow({
  category,
  flashing,
  onFlashEnd,
}: {
  category: SidebarCategory
  /** A channel was just dropped here */
  flashing: boolean
  onFlashEnd: () => void
}) {
  const pathname = usePathname()
  const href = `/categories/${category.id}`
  const active = pathname === href || pathname.startsWith(`${href}/`)
  const isPinned = category.pinnedPosition !== null
  const [pending, startTransition] = useTransition()

  function togglePin() {
    startTransition(async () => {
      try {
        await setCategoryPinned(category.id, !isPinned)
      } catch {
        toast.error(
          isPinned
            ? "Could not unpin the category"
            : "Could not pin the category",
        )
      }
    })
  }

  const { setNodeRef, isOver } = useDroppable({
    id: `category-drop-${category.id}`,
    data: {
      type: "category",
      categoryId: category.id,
      categoryName: category.name,
    },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group relative rounded-lg transition-colors",
        isOver && "bg-primary/12 ring-2 ring-primary/40 ring-inset",
      )}
    >
      {flashing && (
        <span
          aria-hidden
          onAnimationEnd={onFlashEnd}
          className="pointer-events-none absolute inset-0 animate-drop-flash rounded-lg bg-primary/20 opacity-0 ring-2 ring-primary/50 ring-inset"
        />
      )}
      <Link
        href={href}
        className={cn(
          "flex items-center gap-3 rounded-lg py-2 pl-3 pr-9 text-sm font-medium transition-colors",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-sidebar-border/80"
            : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
        )}
      >
        <span className="text-sm leading-none shrink-0">
          {category.emoji ?? "📁"}
        </span>
        <span className="truncate">{category.name}</span>
      </Link>
      <button
        type="button"
        onClick={togglePin}
        disabled={pending}
        aria-pressed={isPinned}
        aria-label={`${isPinned ? "Unpin" : "Pin"} ${category.name}`}
        title={isPinned ? "Unpin" : "Pin"}
        className={cn(
          "absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-opacity hover:bg-muted hover:text-foreground disabled:opacity-40",
          !isPinned &&
            "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-60",
        )}
      >
        <Pin className={cn("h-3.5 w-3.5", isPinned && "fill-current")} />
      </button>
    </div>
  )
}

export function Sidebar({
  categories,
  sections,
  user,
  flashedCategoryId,
  onFlashEnd,
}: {
  categories: SidebarCategory[]
  sections: SidebarSection[]
  user: SidebarUser
  flashedCategoryId: string | null
  onFlashEnd: () => void
}) {
  const pathname = usePathname()
  const [search, setSearch] = useState("")
  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  )
  const unpinned = filteredCategories.filter((c) => c.pinnedPosition === null)
  const groups = [
    {
      id: "pinned",
      name: "Pinned",
      categories: filteredCategories.filter((c) => c.pinnedPosition !== null),
    },
    ...sections.map((s) => ({
      id: s.id,
      name: s.name,
      categories: unpinned.filter((c) => c.sectionId === s.id),
    })),
    {
      id: "other",
      name: "Other",
      categories: unpinned.filter((c) => c.sectionId === null),
    },
  ].filter((group) => group.categories.length > 0)

  return (
    <aside className="vt-sidebar hidden md:flex w-60 lg:w-64 shrink-0 flex-col min-h-0 self-stretch overflow-hidden border-r border-border/80 bg-sidebar text-sidebar-foreground shadow-[1px_0_0_0_oklch(0_0_0/0.04)] dark:shadow-[1px_0_0_0_oklch(1_0_0/0.06)]">
      <div className="px-4 py-5 border-b border-sidebar-border">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold text-lg tracking-tight"
        >
          <img src="/logo.svg" alt="" className="size-6" />
          YouTube Box
        </Link>
      </div>

      <nav className="px-2 py-3 space-y-0.5 border-b border-sidebar-border">
        {primaryNav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              pathname === href || pathname.startsWith(href + "/")
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm ring-1 ring-sidebar-border/80"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <Icon className="h-4 w-4 opacity-90" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-3 pt-4 pb-2 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Your categories
        </p>
        {categories.length > 0 && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
        )}
      </div>

      <ScrollArea className="flex-1 min-h-0 px-2">
        <div className="space-y-0.5 pb-2 pr-1">
          {categories.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-2 leading-relaxed">
              No categories yet.{" "}
              <Link
                href="/categories/new"
                className="underline hover:text-foreground"
              >
                Create one
              </Link>
            </p>
          ) : filteredCategories.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-2">
              No results.
            </p>
          ) : (
            groups.map((group) => (
              <AnimatedItem key={group.id} layer="in-sidebar">
                <div className="space-y-0.5 pt-2 first:pt-0">
                  {sections.length > 0 && (
                    <p className="truncate px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                      {group.name}
                    </p>
                  )}
                  {group.categories.map((c) => (
                    <AnimatedItem
                      key={c.id}
                      name={`side-${c.id}`}
                      layer="in-sidebar"
                    >
                      <CategoryNavRow
                        category={c}
                        flashing={c.id === flashedCategoryId}
                        onFlashEnd={onFlashEnd}
                      />
                    </AnimatedItem>
                  ))}
                </div>
              </AnimatedItem>
            ))
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-sidebar-border px-2 py-3 space-y-0.5">
        <Link
          href="/categories/new"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname === "/categories/new"
              ? "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-sidebar-border/80"
              : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
          )}
        >
          <Plus className="h-4 w-4 opacity-90" />
          New category
        </Link>
      </div>
      <div className="border-t border-sidebar-border px-2 py-3">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 transition-colors",
            pathname === "/settings" || pathname === "/categories"
              ? "bg-sidebar-accent text-sidebar-accent-foreground ring-1 ring-sidebar-border/80"
              : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
          )}
        >
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt=""
              referrerPolicy="no-referrer"
              className="size-8 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="size-8 shrink-0 rounded-full bg-muted" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {user.name ?? user.email}
            </p>
            <p className="text-xs text-muted-foreground">Settings</p>
          </div>
          <Settings className="h-4 w-4 shrink-0 opacity-90" />
        </Link>
      </div>
    </aside>
  )
}
