"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { saveVideoByUrl } from "@/actions/saved"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { parseVideoId } from "@/lib/saved"

export function SaveLinkForm({
  onSaved,
}: {
  onSaved: (videoId: string) => void
}) {
  const [url, setUrl] = useState("")
  const [pending, startTransition] = useTransition()
  // Held back until a paste, blur or submit, so typing a link doesn't flash an error.
  const [check, setCheck] = useState(false)
  const invalid = check && !!url.trim() && !parseVideoId(url)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setCheck(true)
    if (pending || !parseVideoId(url)) return
    startTransition(async () => {
      try {
        const result = await saveVideoByUrl(url)
        if ("error" in result) {
          toast.error(result.error)
          return
        }
        onSaved(result.videoId)
        setUrl("")
        setCheck(false)
        if (result.alreadySaved)
          toast.info(`“${result.title}” is already saved.`)
        else {
          toast.success(`Saved “${result.title}”`, {
            description: result.wasWatched
              ? "It’s no longer marked as watched."
              : undefined,
          })
        }
      } catch {
        toast.error("Could not save the video")
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-1.5">
      <div className="flex gap-2">
        <Input
          type="text"
          inputMode="url"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value)
            if (!e.target.value) setCheck(false)
          }}
          onPaste={() => setCheck(true)}
          onBlur={() => setCheck(true)}
          placeholder="Paste a YouTube video link"
          aria-label="YouTube video link"
          aria-invalid={invalid}
          aria-describedby={invalid ? "save-link-error" : undefined}
        />
        <Button type="submit" disabled={pending || !url.trim() || invalid}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      {invalid && (
        <p
          id="save-link-error"
          role="alert"
          className="text-xs text-destructive"
        >
          That doesn’t look like a YouTube video link.
        </p>
      )}
    </form>
  )
}
