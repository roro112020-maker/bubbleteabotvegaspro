import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getSnipe, getEditSnipe } from "../../systems/snipe.js";
import { errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("snipe")
  .setDescription("Afficher le dernier message supprimé/édité dans ce salon")
  .addSubcommand((sub) => sub.setName("deleted").setDescription("Dernier message supprimé"))
  .addSubcommand((sub) =>
    sub
      .setName("edited")
      .setDescription("Dernière édition d'un utilisateur")
      .addUserOption((opt) => opt.setName("utilisateur").setDescription("L'utilisateur").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();

  if (sub === "deleted") {
    const snipe = getSnipe(interaction.channelId);
    if (!snipe) {
      return interaction.reply({ embeds: [errorEmbed("Rien à snipper", "Aucun message supprimé récemment dans ce salon.")], ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setColor(0xe74c3c)
      .setTitle("🗑️ Message supprimé")
      .setDescription(snipe.content)
      .setAuthor({ name: snipe.authorTag, iconURL: snipe.authorAvatar ?? undefined })
      .setTimestamp(snipe.deletedAt)
      .setFooter({ text: `Dans <#${snipe.channelId}>` });

    if (snipe.attachments.length > 0) {
      embed.addFields({ name: "📎 Pièces jointes", value: snipe.attachments.join("\n").slice(0, 1024) });
    }

    return interaction.reply({ embeds: [embed] });
  }

  if (sub === "edited") {
    const user = interaction.options.getUser("utilisateur", true);
    const snipe = getEditSnipe(interaction.guildId!, user.id);
    if (!snipe) {
      return interaction.reply({ embeds: [errorEmbed("Rien à snipper", `Aucune édition récente de ${user.tag}.`)], ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setColor(0xf39c12)
      .setTitle("✏️ Message édité")
      .setAuthor({ name: snipe.authorTag })
      .addFields(
        { name: "Avant", value: snipe.before.slice(0, 1024) || "…", inline: false },
        { name: "Après", value: snipe.after.slice(0, 1024) || "…", inline: false },
      )
      .setTimestamp(snipe.editedAt)
      .setFooter({ text: `Dans <#${snipe.channelId}>` });

    return interaction.reply({ embeds: [embed] });
  }
}
