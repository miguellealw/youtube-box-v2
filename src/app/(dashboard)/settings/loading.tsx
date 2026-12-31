import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Each height matches the card's content.
const CARDS = [
  ["Google account", "h-12"],
  ["YouTube channel", "h-12"],
  ["Theme", "h-10"],
  ["Saved for later", "h-10"],
  ["Categories", "h-10"],
]

export default function Loading() {
  return (
    <div data-route-loading className="space-y-6 max-w-3xl w-full">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your account and preferences.
        </p>
      </div>
      {CARDS.map(([title, height]) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Skeleton className={`w-full ${height}`} />
          </CardContent>
        </Card>
      ))}
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  )
}
