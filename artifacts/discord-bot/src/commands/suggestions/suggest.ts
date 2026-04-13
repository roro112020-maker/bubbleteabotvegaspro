import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, TextChannel } from "discord.js";
import { db } from "@workspace/db";
import { suggestionsTable, guildSettingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { successEmbed, errorEmbed, infoEmbed } from "../../utils/embeds.js";

export const data = new SlashCommandBuilder()
  .setName("suggest")
  .setDescription("Gérer les suggestions")
  .addSubcommand((sub) =>
    sub.setName("add").setDescription("Faire une suggestion").addStringOption((opt) => opt.setName("suggestion").setDescription("Ta suggestion").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("approve")
      .setDescription("Approuver une suggestion (modérateurs)")
      .addIntegerOption((opt) => opt.setName("id").setDescription("ID de la suggestion").setRequired(true))
      .addStringOption((opt) => opt.setName("réponse").setDescription("Réponse optionnelle").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("reject")
      .setDescription("Refuser une suggestion (modérateurs)")
      .addIntegerOption((opt) => opt.setName("id").setDescription("ID de la suggestion").setRequired(true))
      .addStringOption((opt) => opt.setName("réponse").setDescription("Raison du refus").setRequired(false)),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  if (sub === "add") {
    const content = interaction.options.getString("suggestion", true);
    const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));

    const [inserted] = await db
      .insert(suggestionsTable)
      .values({ guildId, userId: interaction.user.id, content })
      .returning();

    // Post to suggestion channel if configured
    if (settings?.suggestionChannelId) {
      const channel = interaction.guild?.channels.cache.get(settings.suggestionChannelId) as TextChannel;
      if (channel) {
        const embed = new EmbedBuilder()
          .setColor(0x3498db)
          .setTitle(`💡 Suggestion #${inserted.id}`)
          .setDescription(content)
          .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
          .addFields({ name: "Statut", value: "⏳ En attente" })
          .setTimestamp();

        const msg = await channel.send({ embeds: [embed] });
        await msg.react("👍");
        await msg.react("👎");

        await db.update(suggestionsTable).set({ messageId: msg.id }).where(eq(suggestionsTable.id, inserted.id));
      }
    }

    await interaction.reply({ embeds: [successEmbed("✅ Suggestion envoyée", `Ta suggestion **#${inserted.id}** a été soumise !`)], ephemeral: true });

  } else if (sub === "approve" || sub === "reject") {
    const member = interaction.guild?.members.cache.get(interaction.user.id);
    if (!member?.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return interaction.reply({ embeds: [errorEmbed("Erreur", "Tu n'as pas la permission de modérer les suggestions.")], ephemeral: true });
    }

    const id = interaction.options.getInteger("id", true);
    const response = interaction.options.getString("réponse") ?? (sub === "approve" ? "Approuvé." : "Refusé.");
    const status = sub === "approve" ? "approved" : "rejected";

    const [suggestion] = await db.select().from(suggestionsTable).where(and(eq(suggestionsTable.id, id), eq(suggestionsTable.guildId, guildId)));

    if (!suggestion) return interaction.reply({ embeds: [errorEmbed("Erreur", `Suggestion #${id} introuvable.`)], ephemeral: true });

    await db.update(suggestionsTable).set({ status, response }).where(eq(suggestionsTable.id, id));

    // Update embed in suggestion channel
    const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
    if (settings?.suggestionChannelId && suggestion.messageId) {
      const channel = interaction.guild?.channels.cache.get(settings.suggestionChannelId) as TextChannel;
      if (channel) {
        try {
          const msg = await channel.messages.fetch(suggestion.messageId);
          const embed = new EmbedBuilder()
            .setColor(sub === "approve" ? 0x2ecc71 : 0xe74c3c)
            .setTitle(`💡 Suggestion #${id}`)
            .setDescription(suggestion.content)
            .setAuthor({ name: `<@${suggestion.userId}>` })
            .addFields(
              { name: "Statut", value: sub === "approve" ? "✅ Approuvé" : "❌ Refusé", inline: true },
              { name: "Réponse", value: response, inline: true },
              { name: "Décision par", value: interaction.user.tag, inline: true },
            )
            .setTimestamp();
          await msg.edit({ embeds: [embed] });
        } catch {}
      }
    }

    await interaction.reply({ embeds: [successEmbed(`Suggestion ${sub === "approve" ? "approuvée" : "refusée"}`, `La suggestion #${id} a été traitée.`)], ephemeral: true });
  }
}
