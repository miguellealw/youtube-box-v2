import { useState } from "react"

/** A short "pop" for an icon, started by the user's own click and never by incoming data. */
export function usePop() {
  const [popping, setPopping] = useState(false)
  return {
    pop: () => setPopping(true),
    iconProps: {
      className: popping ? "animate-pop" : undefined,
      onAnimationEnd: () => setPopping(false),
    },
  }
}
