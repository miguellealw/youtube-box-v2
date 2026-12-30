"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { SidebarCategory, SidebarSection } from "@/components/sidebar"

type ShellData = {
  categories: SidebarCategory[]
  sections: SidebarSection[]
  /** Whether "Continue watching" will have anything in it */
  hasProgress: boolean
}

const ShellDataContext = createContext<ShellData>({
  categories: [],
  sections: [],
  hasProgress: false,
})

/** What the layout has already loaded, so loading skeletons can show the real thing. */
export function ShellDataProvider({
  value,
  children,
}: {
  value: ShellData
  children: ReactNode
}) {
  return <ShellDataContext value={value}>{children}</ShellDataContext>
}

export const useShellData = () => useContext(ShellDataContext)
