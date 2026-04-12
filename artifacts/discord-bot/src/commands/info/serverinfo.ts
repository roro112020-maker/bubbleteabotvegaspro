import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("serverinfo")
  .setDescription("Afficher les informations du serveur");

export async function execute(interaction: ChatInputCommandInteraction) {
  const guild = interaction.guild!;

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(guild.name)
    .setThumbnail(guild.iconURL({ size: 256 }))
    .addFields(
      { name: "Proprietaire", value: `<@${guild.ownerId}>`, inline: true },
      { name: "Membres", value: `${guild.memberCount}`, inline: true },
      { name: "Roles", value: `${guild.roles.cache.size}`, inline: true },
      { name: "Salons texte", value: `${guild.channels.cache.filter((c) => c.type === 0).size}`, inline: true },
      { name: "Salons vocaux", value: `${guild.channels.cache.filter((c) => c.type === 2).size}`, inline: true },
      { name: "Emojis", value: `${guild.emojis.cache.size}`, inline: true },
      { name: "Boost", value: `Niveau ${guild.premiumTier} (${guild.premiumSubscriptionCount ?? 0} boosts)`, inline: true },
      { name: "Cree le", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
