import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { db } from "@workspace/db";
import { blacklistTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { successEmbed, errorEmbed, infoEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("blacklist")
  .setDescription("Gerer la blacklist du serveur")
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Ajouter un utilisateur a la blacklist")
      .addUserOption((opt) => opt.setName("membre").setDescription("L'utilisateur a blacklist").setRequired(true))
      .addStringOption((opt) => opt.setName("raison").setDescription("Raison de la blacklist").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("remove")
      .setDescription("Retirer un utilisateur de la blacklist")
      .addUserOption((opt) => opt.setName("membre").setDescription("L'utilisateur a retirer").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("list").setDescription("Afficher la liste des utilisateurs blacklistes"))
  .addSubcommand((sub) =>
    sub
      .setName("check")
      .setDescription("Verifier si un utilisateur est blackliste")
      .addUserOption((opt) => opt.setName("membre").setDescription("L'utilisateur a verifier").setRequired(true)),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (subcommand) {
    case "add": {
      const target = interaction.options.getUser("membre", true);
      const reason = interaction.options.getString("raison") ?? "Aucune raison fournie";

      const existing = await db
        .select()
        .from(blacklistTable)
        .where(and(eq(blacklistTable.userId, target.id), eq(blacklistTable.guildId, guildId)));

      if (existing.length > 0) {
        return interaction.reply({
          embeds: [errorEmbed("Deja blackliste", `**${target.tag}** est deja dans la blacklist.`)],
          ephemeral: true,
        });
      }

      await db.insert(blacklistTable).values({
        userId: target.id,
        guildId,
        reason,
        addedBy: interaction.user.id,
      });

      try {
        const member = interaction.guild?.members.cache.get(target.id);
        if (member?.bannable) {
          await member.ban({ reason: `Blackliste: ${reason}` });
        }
      } catch {}

      await interaction.reply({
        embeds: [
          successEmbed(
            "Utilisateur blackliste",
            `**${target.tag}** a ete ajoute a la blacklist.\n**Raison:** ${reason}`,
          ),
        ],
      });
      await sendLog(
        interaction.client,
        guildId,
        "Blacklist - Ajout",
        `**Utilisateur:** ${target.tag} (${target.id})\n**Raison:** ${reason}\n**Par:** ${interaction.user.tag}`,
      );
      break;
    }

    case "remove": {
      const target = interaction.options.getUser("membre", true);

      const result = await db
        .delete(blacklistTable)
        .where(and(eq(blacklistTable.userId, target.id), eq(blacklistTable.guildId, guildId)));

      if ((result as any).rowCount === 0) {
        return interaction.reply({
          embeds: [errorEmbed("Non trouve", `**${target.tag}** n'est pas dans la blacklist.`)],
          ephemeral: true,
        });
      }

      try {
        await interaction.guild?.members.unban(target.id, "Retire de la blacklist");
      } catch {}

      await interaction.reply({
        embeds: [successEmbed("Utilisateur retire", `**${target.tag}** a ete retire de la blacklist.`)],
      });
      await sendLog(
        interaction.client,
        guildId,
        "Blacklist - Retrait",
        `**Utilisateur:** ${target.tag} (${target.id})\n**Par:** ${interaction.user.tag}`,
      );
      break;
    }

    case "list": {
      const entries = await db.select().from(blacklistTable).where(eq(blacklistTable.guildId, guildId));

      if (entries.length === 0) {
        return interaction.reply({
          embeds: [infoEmbed("Blacklist vide", "Aucun utilisateur n'est dans la blacklist.")],
          ephemeral: true,
        });
      }

      const list = entries
        .map((e, i) => `**${i + 1}.** <@${e.userId}> - ${e.reason} (par <@${e.addedBy}>)`)
        .join("\n");

      await interaction.reply({
        embeds: [infoEmbed(`Blacklist (${entries.length})`, list)],
        ephemeral: true,
      });
      break;
    }

    case "check": {
      const target = interaction.options.getUser("membre", true);

      const entries = await db
        .select()
        .from(blacklistTable)
        .where(and(eq(blacklistTable.userId, target.id), eq(blacklistTable.guildId, guildId)));

      if (entries.length > 0) {
        const e = entries[0];
        await interaction.reply({
          embeds: [
            errorEmbed(
              "Utilisateur blackliste",
              `**${target.tag}** est dans la blacklist.\n**Raison:** ${e.reason}\n**Par:** <@${e.addedBy}>`,
            ),
          ],
          ephemeral: true,
        });
      } else {
        await interaction.reply({
          embeds: [successEmbed("Non blackliste", `**${target.tag}** n'est pas dans la blacklist.`)],
          ephemeral: true,
        });
      }
      break;
    }
  }
}
