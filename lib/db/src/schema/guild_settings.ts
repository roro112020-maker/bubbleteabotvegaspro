import { pgTable, text, serial, boolean, integer } from "drizzle-orm/pg-core";

export const guildSettingsTable = pgTable("guild_settings", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull().unique(),

  // Protection
  antiNuke: boolean("anti_nuke").notNull().default(true),
  nukeThreshold: integer("nuke_threshold").notNull().default(3),
  nukeWindow: integer("nuke_window").notNull().default(10),
  antiRaid: boolean("anti_raid").notNull().default(true),
  raidThreshold: integer("raid_threshold").notNull().default(10),
  raidTimeWindow: integer("raid_time_window").notNull().default(10),

  // Auto-mod
  antiSpam: boolean("anti_spam").notNull().default(false),
  antiLinks: boolean("anti_links").notNull().default(false),
  antiInvite: boolean("anti_invite").notNull().default(false),
  badWords: text("bad_words"),

  // Channels
  logChannelId: text("log_channel_id"),
  modLogChannelId: text("mod_log_channel_id"),
  welcomeChannelId: text("welcome_channel_id"),
  suggestionChannelId: text("suggestion_channel_id"),
  ticketCategoryId: text("ticket_category_id"),

  // Welcome
  welcomeMessage: text("welcome_message"),
  welcomeEmbed: boolean("welcome_embed").notNull().default(true),

  // Roles
  autoRoleId: text("auto_role_id"),
  muteRoleId: text("mute_role_id"),

  // XP
  xpEnabled: boolean("xp_enabled").notNull().default(false),
  xpMultiplier: integer("xp_multiplier").notNull().default(1),

  // Backup
  autoBackup: boolean("auto_backup").notNull().default(false),
  backupInterval: integer("backup_interval").notNull().default(24),
});

export type GuildSettings = typeof guildSettingsTable.$inferSelect;
