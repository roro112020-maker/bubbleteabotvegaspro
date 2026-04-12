import {
  Client,
  Guild,
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import { db } from "@workspace/db";
import { backupsTable, guildSettingsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { successEmbed, errorEmbed, infoEmbed } from "../utils/embeds.js";
import { sendLog } from "../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("backup")
  .setDescription("Gerer les sauvegardes du serveur")
  .addSubcommand((sub) => sub.setName("create").setDescription("Creer une sauvegarde du serveur"))
  .addSubcommand((sub) => sub.setName("list").setDescription("Lister les sauvegardes disponibles"))
  .addSubcommand((sub) =>
    sub
      .setName("load")
      .setDescription("Charger une sauvegarde")
      .addIntegerOption((opt) => opt.setName("id").setDescription("L'ID de la sauvegarde").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Supprimer une sauvegarde")
      .addIntegerOption((opt) => opt.setName("id").setDescription("L'ID de la sauvegarde").setRequired(true)),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

interface BackupData {
  guildName: string;
  guildIcon: string | null;
  roles: Array<{
    name: string;
    color: number;
    hoist: boolean;
    position: number;
    permissions: string;
    mentionable: boolean;
  }>;
  channels: Array<{
    name: string;
    type: number;
    position: number;
    parentName: string | null;
    topic: string | null;
    nsfw: boolean;
    rateLimitPerUser: number;
  }>;
  emojis: Array<{
    name: string;
    url: string;
  }>;
}

async function createBackupData(guild: Guild): Promise<BackupData> {
  const roles = guild.roles.cache
    .filter((r) => r.id !== guild.id && !r.managed)
    .sort((a, b) => b.position - a.position)
    .map((r) => ({
      name: r.name,
      color: r.color,
      hoist: r.hoist,
      position: r.position,
      permissions: r.permissions.bitfield.toString(),
      mentionable: r.mentionable,
    }));

  const channels = guild.channels.cache
    .sort((a, b) => a.position - b.position)
    .map((c) => ({
      name: c.name,
      type: c.type,
      position: c.position,
      parentName: c.parent?.name ?? null,
      topic: (c as any).topic ?? null,
      nsfw: (c as any).nsfw ?? false,
      rateLimitPerUser: (c as any).rateLimitPerUser ?? 0,
    }));

  const emojis = guild.emojis.cache.map((e) => ({
    name: e.name ?? "emoji",
    url: e.url,
  }));

  return {
    guildName: guild.name,
    guildIcon: guild.iconURL(),
    roles,
    channels,
    emojis,
  };
}

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (subcommand) {
    case "create": {
      await interaction.deferReply();
      const backupData = await createBackupData(interaction.guild!);

      const [backup] = await db
        .insert(backupsTable)
        .values({
          guildId,
          backupData: backupData as any,
          createdBy: interaction.user.id,
        })
        .returning();

      await interaction.editReply({
        embeds: [
          successEmbed(
            "Sauvegarde creee",
            `**ID:** ${backup.id}\n**Roles:** ${backupData.roles.length}\n**Salons:** ${backupData.channels.length}\n**Emojis:** ${backupData.emojis.length}`,
          ),
        ],
      });
      await sendLog(interaction.client, guildId, "Sauvegarde creee", `**ID:** ${backup.id}\n**Par:** ${interaction.user.tag}`);
      break;
    }

    case "list": {
      const backups = await db
        .select()
        .from(backupsTable)
        .where(eq(backupsTable.guildId, guildId))
        .orderBy(desc(backupsTable.createdAt))
        .limit(10);

      if (backups.length === 0) {
        return interaction.reply({
          embeds: [infoEmbed("Aucune sauvegarde", "Aucune sauvegarde n'a ete trouvee pour ce serveur.")],
          ephemeral: true,
        });
      }

      const list = backups
        .map(
          (b) =>
            `**#${b.id}** - ${new Date(b.createdAt).toLocaleDateString("fr-FR")} ${new Date(b.createdAt).toLocaleTimeString("fr-FR")} - par <@${b.createdBy}>`,
        )
        .join("\n");

      await interaction.reply({
        embeds: [infoEmbed(`Sauvegardes (${backups.length})`, list)],
        ephemeral: true,
      });
      break;
    }

    case "load": {
      const backupId = interaction.options.getInteger("id", true);

      const [backup] = await db.select().from(backupsTable).where(eq(backupsTable.id, backupId));

      if (!backup || backup.guildId !== guildId) {
        return interaction.reply({
          embeds: [errorEmbed("Erreur", "Sauvegarde introuvable ou n'appartient pas a ce serveur.")],
          ephemeral: true,
        });
      }

      await interaction.deferReply();
      const data = backup.backupData as BackupData;

      try {
        const guild = interaction.guild!;

        for (const roleData of data.roles.reverse()) {
          try {
            const existing = guild.roles.cache.find((r) => r.name === roleData.name);
            if (!existing) {
              await guild.roles.create({
                name: roleData.name,
                color: roleData.color,
                hoist: roleData.hoist,
                mentionable: roleData.mentionable,
                permissions: BigInt(roleData.permissions),
              });
            }
          } catch {}
        }

        const categories = data.channels.filter((c) => c.type === 4);
        const categoryMap = new Map<string, string>();

        for (const cat of categories) {
          try {
            const existing = guild.channels.cache.find((c) => c.name === cat.name && c.type === 4);
            if (!existing) {
              const created = await guild.channels.create({ name: cat.name, type: 4 as any });
              categoryMap.set(cat.name, created.id);
            } else {
              categoryMap.set(cat.name, existing.id);
            }
          } catch {}
        }

        for (const ch of data.channels.filter((c) => c.type !== 4)) {
          try {
            const existing = guild.channels.cache.find((c) => c.name === ch.name);
            if (!existing) {
              await guild.channels.create({
                name: ch.name,
                type: ch.type as any,
                parent: ch.parentName ? categoryMap.get(ch.parentName) : undefined,
              });
            }
          } catch {}
        }

        await interaction.editReply({
          embeds: [successEmbed("Sauvegarde chargee", `La sauvegarde **#${backupId}** a ete restauree avec succes.`)],
        });
        await sendLog(
          interaction.client,
          guildId,
          "Sauvegarde restauree",
          `**ID:** ${backupId}\n**Par:** ${interaction.user.tag}`,
        );
      } catch {
        await interaction.editReply({
          embeds: [errorEmbed("Erreur", "Une erreur est survenue lors de la restauration.")],
        });
      }
      break;
    }

    case "delete": {
      const backupId = interaction.options.getInteger("id", true);

      const [backup] = await db.select().from(backupsTable).where(eq(backupsTable.id, backupId));
      if (!backup || backup.guildId !== guildId) {
        return interaction.reply({
          embeds: [errorEmbed("Erreur", "Sauvegarde introuvable.")],
          ephemeral: true,
        });
      }

      await db.delete(backupsTable).where(eq(backupsTable.id, backupId));
      await interaction.reply({
        embeds: [successEmbed("Sauvegarde supprimee", `La sauvegarde **#${backupId}** a ete supprimee.`)],
      });
      break;
    }
  }
}

export function startAutoBackup(client: Client) {
  setInterval(async () => {
    try {
      const guildsWithAutoBackup = await db
        .select()
        .from(guildSettingsTable)
        .where(eq(guildSettingsTable.autoBackup, true));

      for (const settings of guildsWithAutoBackup) {
        const guild = client.guilds.cache.get(settings.guildId);
        if (!guild) continue;

        const lastBackup = await db
          .select()
          .from(backupsTable)
          .where(eq(backupsTable.guildId, settings.guildId))
          .orderBy(desc(backupsTable.createdAt))
          .limit(1);

        const hoursMs = settings.backupInterval * 60 * 60 * 1000;
        const shouldBackup =
          lastBackup.length === 0 ||
          Date.now() - new Date(lastBackup[0].createdAt).getTime() >= hoursMs;

        if (shouldBackup) {
          const backupData = await createBackupData(guild);
          await db.insert(backupsTable).values({
            guildId: settings.guildId,
            backupData: backupData as any,
            createdBy: client.user?.id ?? "auto",
          });

          console.log(`Sauvegarde auto effectuee pour ${guild.name}`);
          await sendLog(client, settings.guildId, "Sauvegarde automatique", `Sauvegarde automatique du serveur effectuee.`);
        }
      }
    } catch (err) {
      console.error("Erreur sauvegarde auto:", err);
    }
  }, 5 * 60 * 1000);
}
