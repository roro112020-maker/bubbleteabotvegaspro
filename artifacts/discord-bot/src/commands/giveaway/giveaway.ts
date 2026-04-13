import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from "discord.js";
import { db } from "@workspace/db";
import { giveawaysTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { createGiveaway, endGiveaway, scheduleGiveaway } from "../../systems/giveaway.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("giveaway")
  .setDescription("Gérer les giveaways")
  .addSubcommand((sub) =>
    sub
      .setName("start")
      .setDescription("Lancer un giveaway")
      .addStringOption((opt) => opt.setName("lot").setDescription("Ce qui est à gagner").setRequired(true))
      .addIntegerOption((opt) => opt.setName("minutes").setDescription("Durée en minutes").setMinValue(1).setMaxValue(10080).setRequired(true))
      .addIntegerOption((opt) => opt.setName("gagnants").setDescription("Nombre de gagnants").setMinValue(1).setMaxValue(20).setRequired(false))
      .addChannelOption((opt) => opt.setName("salon").setDescription("Salon pour le giveaway (actuel par défaut)").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub.setName("end").setDescription("Terminer un giveaway maintenant").addIntegerOption((opt) => opt.setName("id").setDescription("ID du giveaway").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub.setName("reroll").setDescription("Relancer le tirage d'un giveaway terminé").addIntegerOption((opt) => opt.setName("id").setDescription("ID du giveaway").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("list").setDescription("Lister les giveaways actifs"))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (sub) {
    case "start": {
      const prize = interaction.options.getString("lot", true);
      const minutes = interaction.options.getInteger("minutes", true);
      const winners = interaction.options.getInteger("gagnants") ?? 1;
      const channelOpt = interaction.options.getChannel("salon");
      const channel = (channelOpt ?? interaction.channel) as TextChannel;

      if (!channel?.isTextBased()) {
        return interaction.reply({ embeds: [errorEmbed("Erreur", "Salon invalide.")], ephemeral: true });
      }

      await createGiveaway(channel, prize, winners, minutes * 60_000, interaction.user.id);
      await interaction.reply({ embeds: [successEmbed("🎁 Giveaway lancé!", `**${prize}** dans <#${channel.id}> pour **${minutes} minute(s)**`)], ephemeral: true });
      break;
    }

    case "end": {
      const id = interaction.options.getInteger("id", true);
      const [giveaway] = await db.select().from(giveawaysTable).where(and(eq(giveawaysTable.id, id), eq(giveawaysTable.guildId, guildId)));

      if (!giveaway) return interaction.reply({ embeds: [errorEmbed("Erreur", `Giveaway #${id} introuvable.`)], ephemeral: true });
      if (giveaway.ended) return interaction.reply({ embeds: [errorEmbed("Erreur", "Ce giveaway est déjà terminé.")], ephemeral: true });

      await endGiveaway(interaction.client, id);
      await interaction.reply({ embeds: [successEmbed("✅ Terminé", `Le giveaway #${id} a été clôturé.`)], ephemeral: true });
      break;
    }

    case "reroll": {
      const id = interaction.options.getInteger("id", true);
      const [giveaway] = await db.select().from(giveawaysTable).where(and(eq(giveawaysTable.id, id), eq(giveawaysTable.guildId, guildId)));

      if (!giveaway || !giveaway.ended) {
        return interaction.reply({ embeds: [errorEmbed("Erreur", "Ce giveaway n'est pas terminé ou introuvable.")], ephemeral: true });
      }

      // Re-run the end logic
      await db.update(giveawaysTable).set({ ended: false }).where(eq(giveawaysTable.id, id));
      await endGiveaway(interaction.client, id);
      await interaction.reply({ embeds: [successEmbed("🔄 Reroll effectué", `Le giveaway #${id} a été relancé.`)], ephemeral: true });
      break;
    }

    case "list": {
      const active = await db.select().from(giveawaysTable).where(and(eq(giveawaysTable.guildId, guildId), eq(giveawaysTable.ended, false)));

      if (active.length === 0) {
        return interaction.reply({ embeds: [errorEmbed("Aucun giveaway", "Aucun giveaway actif.")], ephemeral: true });
      }

      const list = active.map((g) => `**#${g.id}** — ${g.prize} — <t:${Math.floor(g.endsAt.getTime() / 1000)}:R>`).join("\n");
      await interaction.reply({ embeds: [successEmbed("🎁 Giveaways actifs", list)], ephemeral: true });
      break;
    }
  }
}
