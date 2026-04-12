import { pgTable, text, serial, boolean, integer } from "drizzle-orm/pg-core";

export const guildSettingsTable = pgTable("guild_settings", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull().unique(),
  antiNuke: boolean("anti_nuke").notNull().default(true),
  antiRaid: boolean("anti_raid").notNull().default(true),
  raidThreshold: integer("raid_threshold").notNull().default(10),
  raidTimeWindow: integer("raid_time_window").notNull().default(10),
  logChannelId: text("log_channel_id"),
  ticketCategoryId: text("ticket_category_id"),
  autoBackup: boolean("auto_backup").notNull().default(false),
  backupInterval: integer("backup_interval").notNull().default(24),
});

export type GuildSettings = typeof guildSettingsTable.$inferSelect;
