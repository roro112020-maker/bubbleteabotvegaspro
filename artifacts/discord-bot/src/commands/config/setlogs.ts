import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed, errorEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("setlogs")
  .setDescription("Configurer les salons de logs")
  .addSubcommand((sub) =>
    sub
      .setName("general")
      .setDescription("Salon de logs général")
      .addChannelOption((opt) => opt.setName("salon").setDescription("Le salon de logs").addChannelTypes(ChannelType.GuildText).setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("mod")
      .setDescription("Salon de logs de modération")
      .addChannelOption((opt) => opt.setName("salon").setDescription("Le salon de logs mod").addChannelTypes(ChannelType.GuildText).setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("disable").setDescription("Désactiver tous les logs"))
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

  if (sub === "general") {
    const channel = interaction.options.getChannel("salon", true);
    await upsert({ logChannelId: channel.id });
    await interaction.reply({ embeds: [successEmbed("✅ Logs configurés", `Salon de logs général: <#${channel.id}>`)] });

  } else if (sub === "mod") {
    const channel = interaction.options.getChannel("salon", true);
    await upsert({ modLogChannelId: channel.id });
    await interaction.reply({ embeds: [successEmbed("✅ Logs mod configurés", `Salon de logs de modération: <#${channel.id}>`)] });

  } else if (sub === "disable") {
    await upsert({ logChannelId: null, modLogChannelId: null });
    await interaction.reply({ embeds: [successEmbed("✅ Logs désactivés", "Tous les salons de logs ont été retirés.")] });
  }
}
