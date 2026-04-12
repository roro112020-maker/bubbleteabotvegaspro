import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  ChannelType,
} from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed, errorEmbed, infoEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("settings")
  .setDescription("Configurer le bot")
  .addSubcommand((sub) =>
    sub
      .setName("antinuke")
      .setDescription("Activer/desactiver l'anti-nuke")
      .addBooleanOption((opt) => opt.setName("activer").setDescription("Activer ou desactiver").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("antiraid")
      .setDescription("Activer/desactiver l'anti-raid")
      .addBooleanOption((opt) => opt.setName("activer").setDescription("Activer ou desactiver").setRequired(true))
      .addIntegerOption((opt) =>
        opt.setName("seuil").setDescription("Nombre de joins avant declenchement").setMinValue(3).setMaxValue(50).setRequired(false),
      )
      .addIntegerOption((opt) =>
        opt.setName("temps").setDescription("Fenetre de temps en secondes").setMinValue(5).setMaxValue(60).setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("logs")
      .setDescription("Definir le salon des logs")
      .addChannelOption((opt) =>
        opt.setName("salon").setDescription("Le salon pour les logs").addChannelTypes(ChannelType.GuildText).setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("tickets")
      .setDescription("Definir la categorie des tickets")
      .addChannelOption((opt) =>
        opt
          .setName("categorie")
          .setDescription("La categorie pour les tickets")
          .addChannelTypes(ChannelType.GuildCategory)
          .setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("autobackup")
      .setDescription("Activer/desactiver la sauvegarde automatique")
      .addBooleanOption((opt) => opt.setName("activer").setDescription("Activer ou desactiver").setRequired(true))
      .addIntegerOption((opt) =>
        opt.setName("intervalle").setDescription("Intervalle en heures (1-168)").setMinValue(1).setMaxValue(168).setRequired(false),
      ),
  )
  .addSubcommand((sub) => sub.setName("view").setDescription("Voir la configuration actuelle"))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

async function getOrCreateSettings(guildId: string) {
  let [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
  if (!settings) {
    [settings] = await db.insert(guildSettingsTable).values({ guildId }).returning();
  }
  return settings;
}

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (subcommand) {
    case "antinuke": {
      const enabled = interaction.options.getBoolean("activer", true);
      await getOrCreateSettings(guildId);
      await db.update(guildSettingsTable).set({ antiNuke: enabled }).where(eq(guildSettingsTable.guildId, guildId));
      await interaction.reply({
        embeds: [successEmbed("Anti-Nuke", `Anti-nuke ${enabled ? "active" : "desactive"}.`)],
      });
      break;
    }

    case "antiraid": {
      const enabled = interaction.options.getBoolean("activer", true);
      const threshold = interaction.options.getInteger("seuil");
      const timeWindow = interaction.options.getInteger("temps");

      await getOrCreateSettings(guildId);
      const updates: any = { antiRaid: enabled };
      if (threshold !== null) updates.raidThreshold = threshold;
      if (timeWindow !== null) updates.raidTimeWindow = timeWindow;

      await db.update(guildSettingsTable).set(updates).where(eq(guildSettingsTable.guildId, guildId));
      await interaction.reply({
        embeds: [
          successEmbed(
            "Anti-Raid",
            `Anti-raid ${enabled ? "active" : "desactive"}.\n${threshold ? `Seuil: ${threshold} joins` : ""}\n${timeWindow ? `Fenetre: ${timeWindow}s` : ""}`,
          ),
        ],
      });
      break;
    }

    case "logs": {
      const channel = interaction.options.getChannel("salon", true);
      await getOrCreateSettings(guildId);
      await db.update(guildSettingsTable).set({ logChannelId: channel.id }).where(eq(guildSettingsTable.guildId, guildId));
      await interaction.reply({
        embeds: [successEmbed("Logs", `Salon des logs defini sur <#${channel.id}>.`)],
      });
      break;
    }

    case "tickets": {
      const category = interaction.options.getChannel("categorie", true);
      await getOrCreateSettings(guildId);
      await db.update(guildSettingsTable).set({ ticketCategoryId: category.id }).where(eq(guildSettingsTable.guildId, guildId));
      await interaction.reply({
        embeds: [successEmbed("Tickets", `Categorie des tickets definie sur **${category.name}**.`)],
      });
      break;
    }

    case "autobackup": {
      const enabled = interaction.options.getBoolean("activer", true);
      const interval = interaction.options.getInteger("intervalle");

      await getOrCreateSettings(guildId);
      const updates: any = { autoBackup: enabled };
      if (interval !== null) updates.backupInterval = interval;

      await db.update(guildSettingsTable).set(updates).where(eq(guildSettingsTable.guildId, guildId));
      await interaction.reply({
        embeds: [
          successEmbed(
            "Sauvegarde auto",
            `Sauvegarde auto ${enabled ? "activee" : "desactivee"}.${interval ? `\nIntervalle: ${interval}h` : ""}`,
          ),
        ],
      });
      break;
    }

    case "view": {
      const settings = await getOrCreateSettings(guildId);
      await interaction.reply({
        embeds: [
          infoEmbed(
            "Configuration du serveur",
            [
              `**Anti-Nuke:** ${settings.antiNuke ? "Active" : "Desactive"}`,
              `**Anti-Raid:** ${settings.antiRaid ? "Active" : "Desactive"} (seuil: ${settings.raidThreshold}, fenetre: ${settings.raidTimeWindow}s)`,
              `**Logs:** ${settings.logChannelId ? `<#${settings.logChannelId}>` : "Non defini"}`,
              `**Categorie tickets:** ${settings.ticketCategoryId ? `Definie` : "Non definie"}`,
              `**Sauvegarde auto:** ${settings.autoBackup ? `Activee (${settings.backupInterval}h)` : "Desactivee"}`,
            ].join("\n"),
          ),
        ],
        ephemeral: true,
      });
      break;
    }
  }
}
