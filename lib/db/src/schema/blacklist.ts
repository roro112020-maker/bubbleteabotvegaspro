import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const blacklistTable = pgTable("blacklist", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  guildId: text("guild_id").notNull(),
  reason: text("reason").notNull().default("Aucune raison fournie"),
  addedBy: text("added_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Blacklist = typeof blacklistTable.$inferSelect;
