import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("avatar")
  .setDescription("Afficher l'avatar d'un utilisateur")
  .addUserOption((opt) => opt.setName("utilisateur").setDescription("L'utilisateur (toi par défaut)").setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser("utilisateur") ?? interaction.user;

  const avatar = user.displayAvatarURL({ size: 4096 });

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(`🖼️ Avatar de ${user.username}`)
    .setImage(avatar)
    .addFields(
      { name: "PNG", value: `[Lien](${user.displayAvatarURL({ extension: "png", size: 4096 })})`, inline: true },
      { name: "JPG", value: `[Lien](${user.displayAvatarURL({ extension: "jpg", size: 4096 })})`, inline: true },
      { name: "WEBP", value: `[Lien](${user.displayAvatarURL({ extension: "webp", size: 4096 })})`, inline: true },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
