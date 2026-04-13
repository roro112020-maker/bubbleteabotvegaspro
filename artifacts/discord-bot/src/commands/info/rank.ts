import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";
import { getUserRank } from "../../systems/xp.js";
import { errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("rank")
  .setDescription("Afficher ton niveau et ton XP")
  .addUserOption((opt) => opt.setName("utilisateur").setDescription("L'utilisateur (toi par défaut)").setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();
  const user = interaction.options.getUser("utilisateur") ?? interaction.user;
  const { rank, entry, nextLevelXp, total } = await getUserRank(interaction.guildId!, user.id);

  if (!entry) {
    return interaction.editReply({ embeds: [errorEmbed("Aucune donnée", `${user.tag} n'a pas encore de XP sur ce serveur.`)] });
  }

  const progress = Math.floor((entry.xp / nextLevelXp) * 20);
  const bar = "█".repeat(progress) + "░".repeat(20 - progress);

  const embed = new EmbedBuilder()
    .setColor(0xf1c40f)
    .setTitle(`🏆 Rang de ${user.username}`)
    .setThumbnail(user.displayAvatarURL())
    .addFields(
      { name: "📊 Niveau", value: `**${entry.level}**`, inline: true },
      { name: "✨ XP", value: `**${entry.xp}** / ${nextLevelXp}`, inline: true },
      { name: "🥇 Classement", value: rank ? `**#${rank}** / ${total}` : "Non classé", inline: true },
      { name: "⬆️ Progression", value: `\`${bar}\` **${Math.floor((entry.xp / nextLevelXp) * 100)}%**` },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
