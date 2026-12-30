"use client"

import { useSyncExternalStore } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
]

const subscribe = () => () => {}

export function ThemeSelect() {
  const { theme, setTheme } = useTheme()
  // The stored theme is unknown on the server, so only highlight it after hydration.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-3 gap-2">
      {options.map(({ value, label, icon: Icon }) => {
        const selected = mounted && theme === value
        return (
          <Button
            key={value}
            variant={selected ? "default" : "outline"}
            aria-pressed={selected}
            onClick={() => setTheme(value)}
            className="h-10"
          >
            <Icon />
            {label}
          </Button>
        )
      })}
    </div>
  )
}
