import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("roll")
  .setDescription("Lancer un ou plusieurs dés 🎲")
  .addIntegerOption((opt) => opt.setName("faces").setDescription("Nombre de faces (défaut: 6)").setMinValue(2).setMaxValue(100).setRequired(false))
  .addIntegerOption((opt) => opt.setName("nombre").setDescription("Nombre de dés (défaut: 1)").setMinValue(1).setMaxValue(20).setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction) {
  const faces = interaction.options.getInteger("faces") ?? 6;
  const count = interaction.options.getInteger("nombre") ?? 1;

  const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * faces) + 1);
  const total = rolls.reduce((a, b) => a + b, 0);

  const embed = new EmbedBuilder()
    .setColor(0x9b59b6)
    .setTitle(`🎲 Lancer de ${count}d${faces}`)
    .addFields(
      { name: "🎯 Résultats", value: rolls.map((r) => `**${r}**`).join(", "), inline: false },
      { name: "➕ Total", value: `**${total}**`, inline: true },
      { name: "📊 Moyenne", value: `**${(total / count).toFixed(1)}**`, inline: true },
    )
    .setFooter({ text: `Lancé par ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
