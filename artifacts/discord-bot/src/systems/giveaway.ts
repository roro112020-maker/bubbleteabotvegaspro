import { Client, TextChannel, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, Message } from "discord.js";
import { db } from "@workspace/db";
import { giveawaysTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

function buildEmbed(prize: string, winners: number, endsAt: Date, hostedBy: string, ended = false, winnerMentions?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(ended ? 0x95a5a6 : 0xf1c40f)
    .setTitle(ended ? `🎉 Giveaway Terminé: ${prize}` : `🎁 GIVEAWAY: ${prize}`)
    .addFields(
      { name: "🏆 Gagnants", value: `${winners}`, inline: true },
      { name: "⏰ Fin", value: `<t:${Math.floor(endsAt.getTime() / 1000)}:R>`, inline: true },
      { name: "🎫 Organisé par", value: `<@${hostedBy}>`, inline: true },
    )
    .setTimestamp();

  if (ended && winnerMentions) {
    embed.addFields({ name: "🎊 Gagnant(s)", value: winnerMentions });
  } else if (!ended) {
    embed.setFooter({ text: "Cliquez sur le bouton pour participer !" });
  }

  return embed;
}

export async function createGiveaway(
  channel: TextChannel,
  prize: string,
  winnersCount: number,
  durationMs: number,
  hostedBy: string,
): Promise<void> {
  const endsAt = new Date(Date.now() + durationMs);

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("giveaway_enter").setLabel("🎁 Participer").setStyle(ButtonStyle.Primary),
  );

  const msg = await channel.send({ embeds: [buildEmbed(prize, winnersCount, endsAt, hostedBy)], components: [row] });

  await db.insert(giveawaysTable).values({
    guildId: channel.guildId,
    channelId: channel.id,
    messageId: msg.id,
    prize,
    winners: winnersCount,
    hostedBy,
    endsAt,
  });
}

export async function endGiveaway(client: Client, giveawayId: number): Promise<void> {
  const [giveaway] = await db.select().from(giveawaysTable).where(eq(giveawaysTable.id, giveawayId));
  if (!giveaway || giveaway.ended) return;

  try {
    const channel = client.channels.cache.get(giveaway.channelId) as TextChannel;
    if (!channel || !giveaway.messageId) return;

    const msg = await channel.messages.fetch(giveaway.messageId);
    const reactions = await msg.reactions.cache;

    // Collect participants from button interaction tracking (in-memory Map)
    const participants = giveawayParticipants.get(giveaway.messageId) ?? new Set<string>();
    const pool = [...participants].filter((id) => id !== giveaway.hostedBy);

    const winnerIds: string[] = [];
    while (winnerIds.length < giveaway.winners && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      winnerIds.push(pool.splice(idx, 1)[0]);
    }

    const winnerMentions = winnerIds.length > 0 ? winnerIds.map((id) => `<@${id}>`).join(", ") : "Aucun participant.";

    await msg.edit({
      embeds: [buildEmbed(giveaway.prize, giveaway.winners, giveaway.endsAt, giveaway.hostedBy, true, winnerMentions)],
      components: [],
    });

    if (winnerIds.length > 0) {
      await channel.send({ content: `🎉 Félicitations ${winnerMentions} ! Vous avez gagné **${giveaway.prize}** !` });
    } else {
      await channel.send({ content: `Le giveaway **${giveaway.prize}** est terminé mais personne n'a participé.` });
    }

    await db.update(giveawaysTable).set({ ended: true, winnerIds: winnerIds.join(",") }).where(eq(giveawaysTable.id, giveawayId));
  } catch (err) {
    console.error("Giveaway end error:", err);
  }
}

// Participants tracker: messageId -> Set<userId>
export const giveawayParticipants = new Map<string, Set<string>>();

export function scheduleGiveaway(client: Client, giveawayId: number, endsAt: Date): void {
  const delay = Math.max(0, endsAt.getTime() - Date.now());
  setTimeout(() => endGiveaway(client, giveawayId), delay);
}

// Restore active giveaways on startup
export async function restoreGiveaways(client: Client): Promise<void> {
  const active = await db.select().from(giveawaysTable).where(eq(giveawaysTable.ended, false));
  for (const g of active) {
    if (g.id && g.endsAt) {
      scheduleGiveaway(client, g.id, g.endsAt);
    }
  }
  console.log(`🎁 ${active.length} giveaways restaurés.`);
}
