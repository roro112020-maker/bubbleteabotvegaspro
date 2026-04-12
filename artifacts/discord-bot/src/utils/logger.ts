import { Client, TextChannel } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logEmbed } from "./embeds.js";

export async function sendLog(client: Client, guildId: string, title: string, description: string) {
  try {
    const [settings] = await db
      .select()
      .from(guildSettingsTable)
      .where(eq(guildSettingsTable.guildId, guildId));

    if (!settings?.logChannelId) return;

    const channel = client.channels.cache.get(settings.logChannelId) as TextChannel;
    if (!channel) return;

    await channel.send({ embeds: [logEmbed(title, description)] });
  } catch {
    // silently fail if log channel is unavailable
  }
}
