import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

const POSITIVE = ["Oui, absolument !", "C'est certain !", "Sans aucun doute !", "Tu peux compter dessus.", "Les signes pointent vers oui.", "Les perspectives sont bonnes.", "Très probablement."];
const NEGATIVE = ["Non, pas du tout.", "Mes sources disent non.", "Très peu probable.", "Outlook pas bon.", "Non.", "Ne compte pas là-dessus."];
const NEUTRAL = ["Réessaye plus tard.", "Concentre-toi et repose la question.", "Difficile à dire maintenant.", "C'est difficile à prédire.", "La réponse n'est pas claire."];

const COLORS: Record<string, number> = { positive: 0x2ecc71, negative: 0xe74c3c, neutral: 0xf39c12 };

export const data = new SlashCommandBuilder()
  .setName("8ball")
  .setDescription("Pose une question à la boule magique 🎱")
  .addStringOption((opt) => opt.setName("question").setDescription("Ta question").setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction) {
  const question = interaction.options.getString("question", true);
  const rand = Math.random();
  let type: string, answer: string;

  if (rand < 0.45) { type = "positive"; answer = POSITIVE[Math.floor(Math.random() * POSITIVE.length)]; }
  else if (rand < 0.75) { type = "negative"; answer = NEGATIVE[Math.floor(Math.random() * NEGATIVE.length)]; }
  else { type = "neutral"; answer = NEUTRAL[Math.floor(Math.random() * NEUTRAL.length)]; }

  const embed = new EmbedBuilder()
    .setColor(COLORS[type])
    .setTitle("🎱 Boule Magique")
    .addFields(
      { name: "❓ Question", value: question },
      { name: "🔮 Réponse", value: `**${answer}**` },
    )
    .setFooter({ text: `Demandé par ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
