import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  GuildMember,
} from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("ban")
  .setDescription("Bannir un membre du serveur")
  .addUserOption((opt) => opt.setName("membre").setDescription("Le membre a bannir").setRequired(true))
  .addStringOption((opt) => opt.setName("raison").setDescription("Raison du ban").setRequired(false))
  .addIntegerOption((opt) =>
    opt
      .setName("jours")
      .setDescription("Nombre de jours de messages a supprimer (0-7)")
      .setMinValue(0)
      .setMaxValue(7)
      .setRequired(false),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser("membre", true);
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";
  const days = interaction.options.getInteger("jours") ?? 0;

  const member = interaction.guild?.members.cache.get(target.id) as GuildMember | undefined;

  if (target.id === interaction.user.id) {
    return interaction.reply({ embeds: [errorEmbed("Erreur", "Tu ne peux pas te bannir toi-meme.")], ephemeral: true });
  }

  if (member && !member.bannable) {
    return interaction.reply({
      embeds: [errorEmbed("Erreur", "Je ne peux pas bannir ce membre. Il a peut-etre un role superieur.")],
      ephemeral: true,
    });
  }

  try {
    await interaction.guild?.members.ban(target, { deleteMessageSeconds: days * 86400, reason });
    await interaction.reply({
      embeds: [
        successEmbed("Membre banni", `**${target.tag}** a ete banni.\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`),
      ],
    });
    await sendLog(
      interaction.client,
      interaction.guildId!,
      "Membre banni",
      `**Utilisateur:** ${target.tag} (${target.id})\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`,
    );
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de bannir ce membre.")], ephemeral: true });
  }
}
