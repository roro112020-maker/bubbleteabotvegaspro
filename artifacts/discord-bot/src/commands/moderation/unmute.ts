import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, GuildMember } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../systems/logging.js";

export const data = new SlashCommandBuilder()
  .setName("unmute")
  .setDescription("Retirer le timeout d'un membre")
  .addUserOption((opt) => opt.setName("membre").setDescription("Le membre à démuter").setRequired(true))
  .addStringOption((opt) => opt.setName("raison").setDescription("Raison").setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getMember("membre") as GuildMember;
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";

  if (!target) return interaction.reply({ embeds: [errorEmbed("Erreur", "Membre introuvable.")], ephemeral: true });

  if (!target.isCommunicationDisabled()) {
    return interaction.reply({ embeds: [errorEmbed("Erreur", "Ce membre n'est pas muté.")], ephemeral: true });
  }

  try {
    await target.timeout(null, `${reason} | Par: ${interaction.user.tag}`);
    await interaction.reply({
      embeds: [successEmbed("🔊 Membre démuté", `**${target.user.tag}** peut à nouveau parler.\n**Raison:** ${reason}`)],
    });
    await sendLog(interaction.client, interaction.guildId!, "🔊 Unmute", `**Utilisateur:** ${target.user.tag} (${target.id})\n**Par:** ${interaction.user.tag}`, "mod");
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de démuter ce membre.")], ephemeral: true });
  }
}
