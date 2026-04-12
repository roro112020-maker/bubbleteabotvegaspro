import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";

export const backupsTable = pgTable("backups", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  backupData: jsonb("backup_data").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Backup = typeof backupsTable.$inferSelect;
