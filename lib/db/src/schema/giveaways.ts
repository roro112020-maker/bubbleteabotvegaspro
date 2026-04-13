import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const giveawaysTable = pgTable("giveaways", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  channelId: text("channel_id").notNull(),
  messageId: text("message_id"),
  prize: text("prize").notNull(),
  winners: integer("winners").notNull().default(1),
  hostedBy: text("hosted_by").notNull(),
  endsAt: timestamp("ends_at").notNull(),
  ended: boolean("ended").notNull().default(false),
  winnerIds: text("winner_ids"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Giveaway = typeof giveawaysTable.$inferSelect;
