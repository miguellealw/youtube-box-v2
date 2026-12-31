// Modified and non-primary clicks keep the browser's link behaviour.
export function playInApp(e: React.MouseEvent, onPlay?: () => void) {
  if (
    !onPlay ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey
  )
    return
  e.preventDefault()
  onPlay()
}
