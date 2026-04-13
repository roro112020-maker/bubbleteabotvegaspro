import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const warnsTable = pgTable("warns", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  moderatorId: text("moderator_id").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Warn = typeof warnsTable.$inferSelect;
