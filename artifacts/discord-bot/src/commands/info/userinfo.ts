import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  GuildMember,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("userinfo")
  .setDescription("Afficher les informations d'un utilisateur")
  .addUserOption((opt) => opt.setName("membre").setDescription("L'utilisateur a inspecter").setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser("membre") ?? interaction.user;
  const member = interaction.guild?.members.cache.get(target.id) as GuildMember | undefined;

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(target.tag)
    .setThumbnail(target.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: "ID", value: target.id, inline: true },
      { name: "Compte cree", value: `<t:${Math.floor(target.createdTimestamp / 1000)}:R>`, inline: true },
    );

  if (member) {
    embed.addFields(
      { name: "A rejoint", value: member.joinedAt ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>` : "Inconnu", inline: true },
      { name: "Roles", value: member.roles.cache.filter((r) => r.id !== interaction.guildId).map((r) => `${r}`).join(", ") || "Aucun", inline: false },
      { name: "Plus haut role", value: `${member.roles.highest}`, inline: true },
    );
  }

  embed.setTimestamp();
  await interaction.reply({ embeds: [embed] });
}
