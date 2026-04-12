import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";

export const ticketsTable = pgTable("tickets", {
  id: serial("id").primaryKey(),
  channelId: text("channel_id").notNull(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  subject: text("subject").notNull().default("Support"),
  closed: boolean("closed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  closedAt: timestamp("closed_at"),
});

export type Ticket = typeof ticketsTable.$inferSelect;
