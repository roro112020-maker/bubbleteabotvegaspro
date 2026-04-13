import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from "discord.js";
import { db } from "@workspace/db";
import { warnsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { successEmbed, errorEmbed, warnEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../systems/logging.js";

export const data = new SlashCommandBuilder()
  .setName("warn")
  .setDescription("Gérer les avertissements d'un membre")
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Avertir un membre")
      .addUserOption((opt) => opt.setName("membre").setDescription("Le membre à avertir").setRequired(true))
      .addStringOption((opt) => opt.setName("raison").setDescription("Raison de l'avertissement").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("list")
      .setDescription("Voir les avertissements d'un membre")
      .addUserOption((opt) => opt.setName("membre").setDescription("Le membre").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("remove")
      .setDescription("Supprimer un avertissement")
      .addIntegerOption((opt) => opt.setName("id").setDescription("L'ID de l'avertissement").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("clear")
      .setDescription("Effacer tous les avertissements d'un membre")
      .addUserOption((opt) => opt.setName("membre").setDescription("Le membre").setRequired(true)),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (sub) {
    case "add": {
      const target = interaction.options.getUser("membre", true);
      const reason = interaction.options.getString("raison", true);

      if (target.bot) return interaction.reply({ embeds: [errorEmbed("Erreur", "Impossible d'avertir un bot.")], ephemeral: true });
      if (target.id === interaction.user.id) return interaction.reply({ embeds: [errorEmbed("Erreur", "Tu ne peux pas t'avertir toi-même.")], ephemeral: true });

      await db.insert(warnsTable).values({
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        reason,
      });

      const warns = await db.select().from(warnsTable).where(and(eq(warnsTable.guildId, guildId), eq(warnsTable.userId, target.id)));

      await interaction.reply({
        embeds: [warnEmbed("⚠️ Avertissement", `**${target.tag}** a été averti.\n**Raison:** ${reason}\n**Total warns:** ${warns.length}`)],
      });

      await sendLog(interaction.client, guildId, "⚠️ Warn ajouté", `**Utilisateur:** ${target.tag} (${target.id})\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}\n**Total:** ${warns.length}`, "mod");

      // DM the warned user
      try {
        await target.send({ embeds: [warnEmbed("⚠️ Avertissement reçu", `Tu as été averti sur **${interaction.guild?.name}**\n**Raison:** ${reason}`)] });
      } catch {}
      break;
    }

    case "list": {
      const target = interaction.options.getUser("membre", true);
      const warns = await db.select().from(warnsTable).where(and(eq(warnsTable.guildId, guildId), eq(warnsTable.userId, target.id)));

      if (warns.length === 0) {
        return interaction.reply({ embeds: [successEmbed("Avertissements", `${target.tag} n'a aucun avertissement.`)], ephemeral: true });
      }

      const list = warns.map((w) => `**#${w.id}** — ${w.reason} *(par <@${w.moderatorId}>)* — <t:${Math.floor(new Date(w.createdAt).getTime() / 1000)}:d>`).join("\n");

      await interaction.reply({
        embeds: [warnEmbed(`⚠️ Warns de ${target.tag}`, `**${warns.length} avertissement(s):**\n${list}`)],
        ephemeral: true,
      });
      break;
    }

    case "remove": {
      const id = interaction.options.getInteger("id", true);
      const [existing] = await db.select().from(warnsTable).where(and(eq(warnsTable.id, id), eq(warnsTable.guildId, guildId)));

      if (!existing) return interaction.reply({ embeds: [errorEmbed("Erreur", `Aucun avertissement #${id} trouvé.`)], ephemeral: true });

      await db.delete(warnsTable).where(eq(warnsTable.id, id));

      await interaction.reply({ embeds: [successEmbed("Warn supprimé", `L'avertissement **#${id}** a été supprimé.`)], ephemeral: true });
      break;
    }

    case "clear": {
      const target = interaction.options.getUser("membre", true);
      await db.delete(warnsTable).where(and(eq(warnsTable.guildId, guildId), eq(warnsTable.userId, target.id)));

      await interaction.reply({ embeds: [successEmbed("Warns effacés", `Tous les avertissements de **${target.tag}** ont été supprimés.`)] });
      break;
    }
  }
}
