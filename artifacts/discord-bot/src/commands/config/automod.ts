import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed, infoEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("automod")
  .setDescription("Configurer l'auto-modération")
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Activer/désactiver les modules d'auto-mod")
      .addBooleanOption((opt) => opt.setName("anti-spam").setDescription("Anti-spam (flood)").setRequired(false))
      .addBooleanOption((opt) => opt.setName("anti-links").setDescription("Bloquer les liens").setRequired(false))
      .addBooleanOption((opt) => opt.setName("anti-invite").setDescription("Bloquer les invitations Discord").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("badwords")
      .setDescription("Définir la liste de mots interdits")
      .addStringOption((opt) =>
        opt.setName("mots").setDescription("Mots séparés par des virgules (vide pour désactiver)").setRequired(true),
      ),
  )
  .addSubcommand((sub) => sub.setName("status").setDescription("Voir la configuration actuelle d'auto-mod"))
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
    const antiSpam = interaction.options.getBoolean("anti-spam");
    const antiLinks = interaction.options.getBoolean("anti-links");
    const antiInvite = interaction.options.getBoolean("anti-invite");

    const update: Partial<typeof guildSettingsTable.$inferInsert> = {};
    if (antiSpam !== null) update.antiSpam = antiSpam!;
    if (antiLinks !== null) update.antiLinks = antiLinks!;
    if (antiInvite !== null) update.antiInvite = antiInvite!;

    await upsert(update);

    const lines: string[] = [];
    if (antiSpam !== null) lines.push(`Anti-Spam: **${antiSpam ? "✅ ON" : "❌ OFF"}**`);
    if (antiLinks !== null) lines.push(`Anti-Links: **${antiLinks ? "✅ ON" : "❌ OFF"}**`);
    if (antiInvite !== null) lines.push(`Anti-Invite: **${antiInvite ? "✅ ON" : "❌ OFF"}**`);

    await interaction.reply({ embeds: [successEmbed("✅ Auto-Mod mis à jour", lines.join("\n"))] });

  } else if (sub === "badwords") {
    const words = interaction.options.getString("mots", true).trim();
    await upsert({ badWords: words || null });

    if (words) {
      const count = words.split(",").filter((w) => w.trim()).length;
      await interaction.reply({ embeds: [successEmbed("✅ Mots interdits mis à jour", `**${count}** mot(s) enregistré(s).`)] });
    } else {
      await interaction.reply({ embeds: [successEmbed("✅ Mots interdits désactivés", "La liste de mots interdits a été vidée.")] });
    }

  } else if (sub === "status") {
    const s = existing;
    const embed = infoEmbed(
      "🛡️ Configuration Auto-Mod",
      [
        `**Anti-Spam:** ${s?.antiSpam ? "✅" : "❌"}`,
        `**Anti-Links:** ${s?.antiLinks ? "✅" : "❌"}`,
        `**Anti-Invite:** ${s?.antiInvite ? "✅" : "❌"}`,
        `**Mots interdits:** ${s?.badWords ? `${s.badWords.split(",").length} mots` : "Désactivé"}`,
      ].join("\n"),
    );
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
}
