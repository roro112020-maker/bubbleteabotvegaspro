import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("kick")
  .setDescription("Expulser un membre du serveur")
  .addUserOption((opt) => opt.setName("membre").setDescription("Le membre a expulser").setRequired(true))
  .addStringOption((opt) => opt.setName("raison").setDescription("Raison du kick").setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser("membre", true);
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";

  const member = interaction.guild?.members.cache.get(target.id);

  if (target.id === interaction.user.id) {
    return interaction.reply({ embeds: [errorEmbed("Erreur", "Tu ne peux pas t'expulser toi-meme.")], ephemeral: true });
  }

  if (!member) {
    return interaction.reply({ embeds: [errorEmbed("Erreur", "Membre introuvable sur ce serveur.")], ephemeral: true });
  }

  if (!member.kickable) {
    return interaction.reply({
      embeds: [errorEmbed("Erreur", "Je ne peux pas expulser ce membre. Il a peut-etre un role superieur.")],
      ephemeral: true,
    });
  }

  try {
    await member.kick(reason);
    await interaction.reply({
      embeds: [
        successEmbed("Membre expulse", `**${target.tag}** a ete expulse.\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`),
      ],
    });
    await sendLog(
      interaction.client,
      interaction.guildId!,
      "Membre expulse",
      `**Utilisateur:** ${target.tag} (${target.id})\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`,
    );
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible d'expulser ce membre.")], ephemeral: true });
  }
}
