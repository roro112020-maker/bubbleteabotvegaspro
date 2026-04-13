import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed, infoEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("autorole")
  .setDescription("Configurer le rôle automatique donné aux nouveaux membres")
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Définir le rôle automatique")
      .addRoleOption((opt) => opt.setName("role").setDescription("Le rôle à donner").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("disable").setDescription("Désactiver le rôle automatique"))
  .addSubcommand((sub) => sub.setName("status").setDescription("Voir le rôle automatique actuel"))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  const [existing] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));

  const upsert = async (data: Partial<typeof guildSettingsTable.$inferInsert>) => {
    if (existing) {
      await db.update(guildSettingsTable).set(data).where(eq(guildSettingsTable.guildId, guildId));
    } else {
      await db.insert(guildSettingsTable).values({ guildId, ...data });
    }
  };

  if (sub === "set") {
    const role = interaction.options.getRole("role", true);
    const botMember = interaction.guild?.members.me;
    if (botMember && role.position >= botMember.roles.highest.position) {
      return interaction.reply({
        embeds: [
          (await import("../../utils/embeds.js")).errorEmbed(
            "Erreur",
            "Ce rôle est au-dessus de mon rôle le plus haut. Je ne pourrai pas l'assigner.",
          ),
        ],
        ephemeral: true,
      });
    }

    await upsert({ autoRoleId: role.id });
    await interaction.reply({ embeds: [successEmbed("✅ Auto-rôle configuré", `Les nouveaux membres recevront <@&${role.id}>.`)] });

  } else if (sub === "disable") {
    await upsert({ autoRoleId: null });
    await interaction.reply({ embeds: [successEmbed("✅ Auto-rôle désactivé", "Aucun rôle ne sera attribué automatiquement.")] });

  } else {
    const roleId = existing?.autoRoleId;
    const embed = infoEmbed("🎭 Auto-Rôle", roleId ? `Rôle actuel: <@&${roleId}>` : "Aucun auto-rôle configuré.");
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
}
