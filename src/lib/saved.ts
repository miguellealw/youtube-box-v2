export const SAVED_TTL_DAYS = 14

const DAY_MS = 24 * 60 * 60 * 1000

/** Videos saved at or before this moment have expired. */
export function savedCutoff() {
  return new Date(Date.now() - SAVED_TTL_DAYS * DAY_MS)
}

/** Rounded up, so a freshly saved video reads 14 and one on its last day reads 1. */
export function daysLeft(savedAt: Date) {
  return Math.ceil((savedAt.getTime() - savedCutoff().getTime()) / DAY_MS)
}
