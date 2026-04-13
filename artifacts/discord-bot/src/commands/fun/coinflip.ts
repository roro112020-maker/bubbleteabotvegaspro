import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("coinflip")
  .setDescription("Lancer une pièce 🪙");

export async function execute(interaction: ChatInputCommandInteraction) {
  const result = Math.random() < 0.5;

  const embed = new EmbedBuilder()
    .setColor(result ? 0xf1c40f : 0x95a5a6)
    .setTitle("🪙 Lancer de pièce")
    .setDescription(`La pièce tourne… et c'est **${result ? "🟡 PILE" : "⚫ FACE"}** !`)
    .setFooter({ text: `Lancé par ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
