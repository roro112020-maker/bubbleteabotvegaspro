import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { successEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("welcome")
  .setDescription("Configurer le système de bienvenue")
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Configurer le salon et message de bienvenue")
      .addChannelOption((opt) => opt.setName("salon").setDescription("Salon de bienvenue").addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption((opt) =>
        opt
          .setName("message")
          .setDescription("Message (utilise {user}, {username}, {server}, {count})")
          .setRequired(false),
      )
      .addBooleanOption((opt) => opt.setName("embed").setDescription("Utiliser un embed ? (défaut: oui)").setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName("disable").setDescription("Désactiver les messages de bienvenue"))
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
    const channel = interaction.options.getChannel("salon", true);
    const message = interaction.options.getString("message");
    const embed = interaction.options.getBoolean("embed") ?? true;

    await upsert({
      welcomeChannelId: channel.id,
      ...(message ? { welcomeMessage: message } : {}),
      welcomeEmbed: embed,
    });

    await interaction.reply({
      embeds: [
        successEmbed(
          "✅ Bienvenue configuré",
          `**Salon:** <#${channel.id}>\n**Message:** ${message ?? "Par défaut"}\n**Embed:** ${embed ? "Oui" : "Non"}\n\nVariables: \`{user}\`, \`{username}\`, \`{server}\`, \`{count}\``,
        ),
      ],
    });

  } else {
    await upsert({ welcomeChannelId: null });
    await interaction.reply({ embeds: [successEmbed("✅ Bienvenue désactivé", "Les messages de bienvenue sont désactivés.")] });
  }
}
