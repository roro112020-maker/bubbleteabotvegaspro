import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

const JOKES = [
  { setup: "Pourquoi les plongeurs plongent-ils toujours en arrière ?", punchline: "Parce que sinon, ils tomberaient dans le bateau !" },
  { setup: "Quel est le comble pour un électricien ?", punchline: "De ne pas être au courant !" },
  { setup: "Que dit une imprimante dans l'eau ?", punchline: "Papier, papier, papier !" },
  { setup: "Pourquoi les informaticiens confondent-ils Halloween et Noël ?", punchline: "Parce que Oct 31 = Dec 25 !" },
  { setup: "Qu'est-ce qu'un crocodile qui surveille la cour d'école ?", punchline: "Un sac à dents !" },
  { setup: "Comment appelle-t-on un chat tombé dans un pot de peinture ?", punchline: "Un chat peint !" },
  { setup: "Pourquoi les canards sont-ils toujours à l'heure ?", punchline: "Parce qu'ils ont un réveil-matin !" },
];

export const data = new SlashCommandBuilder()
  .setName("joke")
  .setDescription("Afficher une blague aléatoire 😂");

export async function execute(interaction: ChatInputCommandInteraction) {
  const joke = JOKES[Math.floor(Math.random() * JOKES.length)];

  const embed = new EmbedBuilder()
    .setColor(0xf1c40f)
    .setTitle("😂 Blague du jour")
    .addFields(
      { name: "❓", value: joke.setup },
      { name: "💡", value: `||${joke.punchline}||` },
    )
    .setFooter({ text: "Cliquez sur la réponse pour la révéler !" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
