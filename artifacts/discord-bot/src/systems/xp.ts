import { Message, TextChannel, EmbedBuilder } from "discord.js";
import { db } from "@workspace/db";
import { xpTable, guildSettingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

// XP per message (random between MIN and MAX)
const XP_MIN = 5;
const XP_MAX = 15;
// Cooldown between XP gains (milliseconds)
const XP_COOLDOWN = 60_000;

// In-memory cooldown tracker: `guildId-userId` -> last XP timestamp
const cooldowns = new Map<string, number>();

function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

export async function handleXp(message: Message): Promise<void> {
  if (!message.guild || message.author.bot || !message.content) return;

  const guildId = message.guildId!;
  const userId = message.author.id;

  // Check if XP is enabled for this guild
  const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
  if (!settings?.xpEnabled) return;

  // Cooldown check
  const key = `${guildId}-${userId}`;
  const lastGain = cooldowns.get(key) ?? 0;
  const now = Date.now();
  if (now - lastGain < XP_COOLDOWN) return;
  cooldowns.set(key, now);

  const gained = Math.floor(Math.random() * (XP_MAX - XP_MIN + 1)) + XP_MIN;

  // Fetch or create XP entry
  const [existing] = await db.select().from(xpTable).where(and(eq(xpTable.guildId, guildId), eq(xpTable.userId, userId)));

  if (!existing) {
    await db.insert(xpTable).values({ guildId, userId, xp: gained, level: 0, lastMessage: new Date() });
    return;
  }

  const newXp = existing.xp + gained;
  const nextLevelXp = xpForLevel(existing.level + 1);

  if (newXp >= nextLevelXp) {
    // Level up!
    const newLevel = existing.level + 1;
    await db.update(xpTable).set({ xp: newXp - nextLevelXp, level: newLevel, lastMessage: new Date() }).where(eq(xpTable.id, existing.id));

    // Send level-up message
    try {
      const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle("⬆️ Niveau Supérieur!")
        .setDescription(`Félicitations <@${userId}> ! Tu passes au **niveau ${newLevel}** ! 🎉`)
        .setThumbnail(message.author.displayAvatarURL())
        .setTimestamp();

      await (message.channel as TextChannel).send({ embeds: [embed] });
    } catch {}
  } else {
    await db.update(xpTable).set({ xp: newXp, lastMessage: new Date() }).where(eq(xpTable.id, existing.id));
  }
}

export async function getUserRank(guildId: string, userId: string) {
  const all = await db.select().from(xpTable).where(eq(xpTable.guildId, guildId));
  all.sort((a, b) => {
    const totalA = xpForLevel(a.level) + a.xp;
    const totalB = xpForLevel(b.level) + b.xp;
    return totalB - totalA;
  });

  const rank = all.findIndex((e) => e.userId === userId) + 1;
  const entry = all.find((e) => e.userId === userId);
  const nextLevelXp = entry ? xpForLevel(entry.level + 1) : 100;

  return { rank: rank || null, entry, nextLevelXp, total: all.length };
}
