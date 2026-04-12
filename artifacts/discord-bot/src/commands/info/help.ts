import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("Afficher toutes les commandes disponibles");

export async function execute(interaction: ChatInputCommandInteraction) {
  const embed = new EmbedBuilder()
    .setColor(0x9b59b6)
    .setTitle("Commandes du Bot de Protection")
    .setDescription("Voici toutes les commandes disponibles :")
    .addFields(
      {
        name: "Moderation",
        value: [
          "`/ban` - Bannir un membre",
          "`/kick` - Expulser un membre",
          "`/unban` - Debannir un utilisateur",
          "`/clear` - Supprimer des messages",
        ].join("\n"),
      },
      {
        name: "Blacklist",
        value: [
          "`/blacklist add` - Ajouter a la blacklist",
          "`/blacklist remove` - Retirer de la blacklist",
          "`/blacklist list` - Voir la blacklist",
          "`/blacklist check` - Verifier un utilisateur",
        ].join("\n"),
      },
      {
        name: "Tickets",
        value: [
          "`/ticket create` - Creer un ticket",
          "`/ticket close` - Fermer un ticket",
          "`/ticket add` - Ajouter un membre au ticket",
          "`/ticket remove` - Retirer un membre du ticket",
          "`/ticket panel` - Envoyer le panneau de tickets",
        ].join("\n"),
      },
      {
        name: "Sauvegarde",
        value: [
          "`/backup create` - Creer une sauvegarde",
          "`/backup list` - Lister les sauvegardes",
          "`/backup load` - Restaurer une sauvegarde",
          "`/backup delete` - Supprimer une sauvegarde",
        ].join("\n"),
      },
      {
        name: "Configuration",
        value: [
          "`/settings antinuke` - Anti-nuke on/off",
          "`/settings antiraid` - Anti-raid on/off + seuil",
          "`/settings logs` - Salon des logs",
          "`/settings tickets` - Categorie des tickets",
          "`/settings autobackup` - Sauvegarde auto on/off",
          "`/settings view` - Voir la config",
        ].join("\n"),
      },
      {
        name: "Informations",
        value: ["`/serverinfo` - Infos du serveur", "`/userinfo` - Infos d'un utilisateur", "`/help` - Cette aide"].join("\n"),
      },
    )
    .setFooter({ text: "Bot de Protection" })
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
