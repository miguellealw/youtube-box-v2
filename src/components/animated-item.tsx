import { ViewTransition, type ReactNode } from "react"

/**
 * Animates its child in, out, and to a new position when an update comes from a
 * transition or `useDeferredValue`. A `name` lets it glide between parents.
 */
export function AnimatedItem({
  name,
  layer = "",
  children,
}: {
  name?: string
  /** Extra class for stacking order, see globals.css */
  layer?: "" | "in-sidebar"
  children: ReactNode
}) {
  return (
    <ViewTransition
      name={name}
      default="none"
      enter={`item-enter ${layer}`}
      exit={`item-exit ${layer}`}
      update={`item-move ${layer}`}
      share={`item-move ${layer}`}
    >
      {children}
    </ViewTransition>
  )
}
