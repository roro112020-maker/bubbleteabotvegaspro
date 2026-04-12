import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("unban")
  .setDescription("Debannir un utilisateur")
  .addStringOption((opt) => opt.setName("id").setDescription("L'ID de l'utilisateur a debannir").setRequired(true))
  .addStringOption((opt) => opt.setName("raison").setDescription("Raison du deban").setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const userId = interaction.options.getString("id", true);
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";

  try {
    await interaction.guild?.members.unban(userId, reason);
    await interaction.reply({
      embeds: [successEmbed("Utilisateur debanni", `L'utilisateur <@${userId}> a ete debanni.\n**Raison:** ${reason}`)],
    });
    await sendLog(
      interaction.client,
      interaction.guildId!,
      "Utilisateur debanni",
      `**ID:** ${userId}\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`,
    );
  } catch {
    await interaction.reply({
      embeds: [errorEmbed("Erreur", "Impossible de debannir cet utilisateur. Verifie que l'ID est correct.")],
      ephemeral: true,
    });
  }
}
