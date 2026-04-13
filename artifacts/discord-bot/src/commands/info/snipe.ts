import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getSnipe } from "../../systems/snipe.js";
import { errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("snipe")
  .setDescription("Affiche le dernier message supprimé d'un utilisateur dans ce salon")
  .addUserOption((opt) =>
    opt.setName("utilisateur").setDescription("L'utilisateur dont tu veux voir le dernier message supprimé").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser("utilisateur", true);
  const snipe = getSnipe(interaction.channelId, user.id);

  if (!snipe) {
    return interaction.reply({
      embeds: [errorEmbed("Rien à snipper", `Aucun message supprimé récemment de **${user.tag}** dans ce salon.`)],
      ephemeral: true,
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0xe74c3c)
    .setAuthor({ name: snipe.authorTag, iconURL: snipe.authorAvatar ?? undefined })
    .setDescription(snipe.content)
    .setFooter({ text: `Message supprimé • ${snipe.deletedAt.toLocaleString("fr-FR")}` })
    .setTimestamp(snipe.deletedAt);

  if (snipe.attachments.length > 0) {
    embed.setImage(snipe.attachments[0]);
    if (snipe.attachments.length > 1) {
      embed.addFields({ name: "📎 Autres pièces jointes", value: snipe.attachments.slice(1).join("\n") });
    }
  }

  await interaction.reply({ embeds: [embed] });
}
