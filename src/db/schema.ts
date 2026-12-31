import {
  pgTable,
  text,
  timestamp,
  integer,
  primaryKey,
  boolean,
} from "drizzle-orm/pg-core"
import type { AdapterAccountType } from "next-auth/adapters"

// ─── Auth.js tables ──────────────────────────────────────────────────────────

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
})

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ],
)

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
})

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })],
)

// ─── App tables ───────────────────────────────────────────────────────────────

export const categories = pgTable("category", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  emoji: text("emoji"),
  /** null when not pinned */
  pinnedPosition: integer("pinnedPosition"),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
})

export const categorySections = pgTable("categorySection", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").default(0).notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
})

/** Keyed by category, so a category is in at most one section. */
export const categorySectionItems = pgTable("categorySectionItem", {
  categoryId: text("categoryId")
    .primaryKey()
    .references(() => categories.id, { onDelete: "cascade" }),
  sectionId: text("sectionId")
    .notNull()
    .references(() => categorySections.id, { onDelete: "cascade" }),
})

export const categoryChannels = pgTable("categoryChannel", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  categoryId: text("categoryId")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  channelId: text("channelId").notNull(),
  channelName: text("channelName").notNull(),
  channelThumbnail: text("channelThumbnail"),
  subscriberCount: text("subscriberCount"),
  addedAt: timestamp("addedAt", { mode: "date" }).defaultNow().notNull(),
})

export const watchedVideos = pgTable(
  "watchedVideo",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: text("videoId").notNull(),
    watchedAt: timestamp("watchedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.videoId] })],
)

export const savedVideos = pgTable(
  "savedVideo",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: text("videoId").notNull(),
    title: text("title").notNull(),
    thumbnail: text("thumbnail").notNull(),
    channelId: text("channelId").notNull(),
    channelName: text("channelName").notNull(),
    publishedAt: text("publishedAt").notNull(),
    durationSeconds: integer("durationSeconds"),
    isShort: boolean("isShort").default(false).notNull(),
    savedAt: timestamp("savedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.videoId] })],
)

export const watchProgress = pgTable(
  "watchProgress",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: text("videoId").notNull(),
    title: text("title").notNull(),
    thumbnail: text("thumbnail").notNull(),
    channelId: text("channelId").notNull(),
    channelName: text("channelName").notNull(),
    publishedAt: text("publishedAt").notNull(),
    positionSeconds: integer("positionSeconds").notNull(),
    durationSeconds: integer("durationSeconds").notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.videoId] })],
)

/** A missing row means every setting is at its default. */
export const userSettings = pgTable("userSettings", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  showArchived: boolean("showArchived").default(true).notNull(),
})

export type User = typeof users.$inferSelect
export type Category = typeof categories.$inferSelect
export type CategoryChannel = typeof categoryChannels.$inferSelect
export type WatchedVideo = typeof watchedVideos.$inferSelect
export type NewCategory = typeof categories.$inferInsert
export type NewCategoryChannel = typeof categoryChannels.$inferInsert
