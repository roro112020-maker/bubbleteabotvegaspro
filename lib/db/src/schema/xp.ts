import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const xpTable = pgTable("xp", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(0),
  lastMessage: timestamp("last_message").notNull().defaultNow(),
});

export type Xp = typeof xpTable.$inferSelect;
