import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("slowmode")
  .setDescription("Définir le mode lent d'un salon")
  .addIntegerOption((opt) =>
    opt.setName("secondes").setDescription("Délai entre les messages (0 pour désactiver, max 21600)").setMinValue(0).setMaxValue(21600).setRequired(true),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels);

export async function execute(interaction: ChatInputCommandInteraction) {
  const seconds = interaction.options.getInteger("secondes", true);
  const channel = interaction.channel as TextChannel;

  try {
    await channel.setRateLimitPerUser(seconds, `Slowmode par ${interaction.user.tag}`);

    if (seconds === 0) {
      await interaction.reply({ embeds: [successEmbed("⏱️ Slowmode désactivé", "Le mode lent a été retiré de ce salon.")] });
    } else {
      await interaction.reply({ embeds: [successEmbed("⏱️ Slowmode activé", `Le mode lent est défini à **${seconds} seconde(s)**`)] });
    }
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de modifier le slowmode.")], ephemeral: true });
  }
}
