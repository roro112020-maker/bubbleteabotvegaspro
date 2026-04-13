import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const suggestionsTable = pgTable("suggestions", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  content: text("content").notNull(),
  messageId: text("message_id"),
  status: text("status").notNull().default("pending"),
  response: text("response"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Suggestion = typeof suggestionsTable.$inferSelect;
