import { signOutAction } from "@/actions/auth"
import { cn } from "@/lib/utils"

export function ReauthNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm",
        className,
      )}
    >
      <p className="font-medium text-destructive">YouTube access has expired</p>
      <p className="mt-1 text-muted-foreground">
        Your YouTube connection needs to be renewed. Please sign out and sign
        back in.
      </p>
      <form action={signOutAction} className="mt-3">
        <button
          type="submit"
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Sign out
        </button>
      </form>
    </div>
  )
}
