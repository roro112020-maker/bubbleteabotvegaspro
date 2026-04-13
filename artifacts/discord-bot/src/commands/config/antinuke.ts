import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed, infoEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("antinuke")
  .setDescription("Configurer le système Anti-Nuke")
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Configurer les paramètres Anti-Nuke")
      .addBooleanOption((opt) => opt.setName("actif").setDescription("Activer/désactiver l'Anti-Nuke").setRequired(false))
      .addIntegerOption((opt) => opt.setName("seuil").setDescription("Nombre d'actions avant déclenchement").setMinValue(2).setMaxValue(20).setRequired(false))
      .addIntegerOption((opt) => opt.setName("fenêtre").setDescription("Fenêtre temporelle en secondes").setMinValue(5).setMaxValue(60).setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName("status").setDescription("Voir la configuration Anti-Nuke"))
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
    const active = interaction.options.getBoolean("actif");
    const threshold = interaction.options.getInteger("seuil");
    const window = interaction.options.getInteger("fenêtre");

    const update: Partial<typeof guildSettingsTable.$inferInsert> = {};
    if (active !== null) update.antiNuke = active!;
    if (threshold !== null) update.nukeThreshold = threshold!;
    if (window !== null) update.nukeWindow = window!;

    await upsert(update);

    await interaction.reply({
      embeds: [
        successEmbed(
          "✅ Anti-Nuke mis à jour",
          [
            active !== null ? `Statut: **${active ? "✅ Activé" : "❌ Désactivé"}**` : "",
            threshold !== null ? `Seuil: **${threshold} actions**` : "",
            window !== null ? `Fenêtre: **${window} secondes**` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        ),
      ],
    });
  } else {
    const s = existing;
    await interaction.reply({
      embeds: [
        infoEmbed(
          "🛡️ Configuration Anti-Nuke",
          [
            `**Statut:** ${s?.antiNuke ? "✅ Activé" : "❌ Désactivé"}`,
            `**Seuil:** ${s?.nukeThreshold ?? 3} actions`,
            `**Fenêtre:** ${s?.nukeWindow ?? 10} secondes`,
          ].join("\n"),
        ),
      ],
      ephemeral: true,
    });
  }
}
