import { eq } from "drizzle-orm"
import { db } from "@/db"
import { userSettings } from "@/db/schema"

export async function getShowArchived(userId: string) {
  const [row] = await db
    .select({ showArchived: userSettings.showArchived })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))

  return row?.showArchived ?? true
}
