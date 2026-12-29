"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { auth } from "@/auth"
import { db } from "@/db"
import { userSettings } from "@/db/schema"

export async function setShowArchived(value: boolean) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Unauthorized")
  const showArchived = z.boolean().parse(value)

  await db
    .insert(userSettings)
    .values({ userId: session.user.id, showArchived })
    .onConflictDoUpdate({ target: userSettings.userId, set: { showArchived } })

  revalidatePath("/settings")
  revalidatePath("/saved")
}
