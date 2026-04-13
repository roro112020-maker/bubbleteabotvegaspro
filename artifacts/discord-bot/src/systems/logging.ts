import { Client, TextChannel, EmbedBuilder, ColorResolvable } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

type LogType = "general" | "mod" | "message" | "member" | "server";

const LOG_COLORS: Record<LogType, ColorResolvable> = {
  general: 0x9b59b6,
  mod: 0xe74c3c,
  message: 0x3498db,
  member: 0x2ecc71,
  server: 0xf39c12,
};

async function getLogChannel(client: Client, guildId: string, type: LogType): Promise<TextChannel | null> {
  try {
    const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
    if (!settings) return null;

    let channelId: string | null | undefined;
    if (type === "mod") {
      channelId = settings.modLogChannelId ?? settings.logChannelId;
    } else {
      channelId = settings.logChannelId;
    }

    if (!channelId) return null;
    return (client.channels.cache.get(channelId) as TextChannel) ?? null;
  } catch {
    return null;
  }
}

export async function sendLog(
  client: Client,
  guildId: string,
  title: string,
  description: string,
  type: LogType = "general",
  fields?: { name: string; value: string; inline?: boolean }[],
) {
  try {
    const channel = await getLogChannel(client, guildId, type);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(LOG_COLORS[type])
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();

    if (fields?.length) embed.addFields(fields);

    await channel.send({ embeds: [embed] });
  } catch {
    // Silently fail — log channel might be deleted or bot has no access
  }
}
