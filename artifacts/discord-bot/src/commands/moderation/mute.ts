import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, GuildMember } from "discord.js";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../systems/logging.js";

const DURATIONS: Record<string, number> = {
  "60s": 60_000,
  "5m": 300_000,
  "10m": 600_000,
  "30m": 1_800_000,
  "1h": 3_600_000,
  "6h": 21_600_000,
  "12h": 43_200_000,
  "24h": 86_400_000,
  "7j": 604_800_000,
};

export const data = new SlashCommandBuilder()
  .setName("mute")
  .setDescription("Réduire au silence (timeout) un membre")
  .addUserOption((opt) => opt.setName("membre").setDescription("Le membre à muter").setRequired(true))
  .addStringOption((opt) =>
    opt
      .setName("durée")
      .setDescription("Durée du timeout")
      .setRequired(true)
      .addChoices(
        { name: "60 secondes", value: "60s" },
        { name: "5 minutes", value: "5m" },
        { name: "10 minutes", value: "10m" },
        { name: "30 minutes", value: "30m" },
        { name: "1 heure", value: "1h" },
        { name: "6 heures", value: "6h" },
        { name: "12 heures", value: "12h" },
        { name: "24 heures", value: "24h" },
        { name: "7 jours", value: "7j" },
      ),
  )
  .addStringOption((opt) => opt.setName("raison").setDescription("Raison du mute").setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getMember("membre") as GuildMember;
  const durationKey = interaction.options.getString("durée", true);
  const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";

  if (!target) return interaction.reply({ embeds: [errorEmbed("Erreur", "Membre introuvable.")], ephemeral: true });
  if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Erreur", "Tu ne peux pas te muter toi-même.")], ephemeral: true });
  if (!target.moderatable) return interaction.reply({ embeds: [errorEmbed("Erreur", "Je ne peux pas muter ce membre (rôle supérieur).")], ephemeral: true });

  const ms = DURATIONS[durationKey];
  try {
    await target.timeout(ms, `${reason} | Par: ${interaction.user.tag}`);
    await interaction.reply({
      embeds: [successEmbed("🔇 Membre muté", `**${target.user.tag}** est réduit au silence pour **${durationKey}**.\n**Raison:** ${reason}`)],
    });

    await sendLog(interaction.client, interaction.guildId!, "🔇 Mute", `**Utilisateur:** ${target.user.tag} (${target.id})\n**Durée:** ${durationKey}\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`, "mod");

    try { await target.send({ embeds: [errorEmbed("🔇 Vous avez été muté", `**Serveur:** ${interaction.guild?.name}\n**Durée:** ${durationKey}\n**Raison:** ${reason}`)] }); } catch {}
  } catch {
    await interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible de muter ce membre.")], ephemeral: true });
  }
}
