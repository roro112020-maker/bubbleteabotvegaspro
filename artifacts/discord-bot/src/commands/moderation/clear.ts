import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  TextChannel,
} from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("clear")
  .setDescription("Supprimer des messages dans le salon")
  .addIntegerOption((opt) =>
    opt.setName("nombre").setDescription("Nombre de messages a supprimer (1-100)").setMinValue(1).setMaxValue(100).setRequired(true),
  )
  .addUserOption((opt) => opt.setName("membre").setDescription("Supprimer uniquement les messages de ce membre").setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

export async function execute(interaction: ChatInputCommandInteraction) {
  const amount = interaction.options.getInteger("nombre", true);
  const targetUser = interaction.options.getUser("membre");
  const channel = interaction.channel as TextChannel;

  try {
    let messages = await channel.messages.fetch({ limit: amount });

    if (targetUser) {
      messages = messages.filter((m) => m.author.id === targetUser.id);
    }

    const deleted = await channel.bulkDelete(messages, true);
    await interaction.reply({
      embeds: [successEmbed("Messages supprimes", `${deleted.size} messages ont ete supprimes.`)],
      ephemeral: true,
    });
    await sendLog(
      interaction.client,
      interaction.guildId!,
      "Messages supprimes",
      `**Salon:** #${channel.name}\n**Nombre:** ${deleted.size}\n**Par:** ${interaction.user.tag}`,
    );
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de supprimer les messages.")], ephemeral: true });
  }
}
