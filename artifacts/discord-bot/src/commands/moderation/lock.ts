import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("lock")
  .setDescription("Verrouiller ou déverrouiller un salon")
  .addSubcommand((sub) =>
    sub.setName("on").setDescription("Verrouiller le salon (plus personne ne peut écrire)")
      .addStringOption((opt) => opt.setName("raison").setDescription("Raison").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub.setName("off").setDescription("Déverrouiller le salon")
      .addStringOption((opt) => opt.setName("raison").setDescription("Raison").setRequired(false)),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels);

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";
  const channel = interaction.channel as TextChannel;

  try {
    if (sub === "on") {
      await channel.permissionOverwrites.edit(interaction.guildId!, { SendMessages: false });
      await interaction.reply({ embeds: [errorEmbed("🔒 Salon verrouillé", `Ce salon a été verrouillé par ${interaction.user.tag}.\n**Raison:** ${reason}`)] });
    } else {
      await channel.permissionOverwrites.edit(interaction.guildId!, { SendMessages: null });
      await interaction.reply({ embeds: [successEmbed("🔓 Salon déverrouillé", `Ce salon a été déverrouillé par ${interaction.user.tag}.`)] });
    }
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de modifier les permissions du salon.")], ephemeral: true });
  }
}
