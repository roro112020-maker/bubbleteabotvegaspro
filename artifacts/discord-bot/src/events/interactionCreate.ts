import { Client, Interaction, Collection } from "discord.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { createTicket } from "../commands/tickets/ticket.js";
import { db } from "@workspace/db";
import { ticketsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { giveawayParticipants } from "../systems/giveaway.js";

export function setupInteractionHandler(client: Client) {
  client.on("interactionCreate", async (interaction: Interaction) => {

    // ── Slash Commands ─────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const commands = (client as any).commands as Collection<string, any>;
      const command = commands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (error) {
        console.error(`Erreur commande ${interaction.commandName}:`, error);
        const reply = {
          embeds: [errorEmbed("Erreur", "Une erreur est survenue lors de l'exécution de cette commande.")],
          ephemeral: true,
        };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(reply).catch(() => {});
        } else {
          await interaction.reply(reply).catch(() => {});
        }
      }
    }

    // ── Buttons ────────────────────────────────────────────
    if (interaction.isButton()) {
      const { customId } = interaction;

      // Ticket: create
      if (customId === "create_ticket") {
        await createTicket(interaction as any, interaction.guildId!, "Support");
        return;
      }

      // Ticket: close
      if (customId === "close_ticket") {
        const channel = interaction.channel;
        if (!channel) return;

        const ticket = await db
          .select()
          .from(ticketsTable)
          .where(and(eq(ticketsTable.channelId, channel.id), eq(ticketsTable.closed, false)));

        if (ticket.length === 0) {
          await interaction.reply({ embeds: [errorEmbed("Erreur", "Ce salon n'est pas un ticket actif.")], ephemeral: true });
          return;
        }

        await db.update(ticketsTable).set({ closed: true, closedAt: new Date() }).where(eq(ticketsTable.channelId, channel.id));

        await interaction.reply({ embeds: [errorEmbed("🔒 Ticket fermé", "Ce ticket sera supprimé dans 5 secondes...")] });

        setTimeout(async () => {
          try { await channel.delete(); } catch {}
        }, 5000);
        return;
      }

      // Giveaway: enter
      if (customId === "giveaway_enter") {
        const messageId = interaction.message.id;
        if (!giveawayParticipants.has(messageId)) {
          giveawayParticipants.set(messageId, new Set());
        }
        const participants = giveawayParticipants.get(messageId)!;

        if (participants.has(interaction.user.id)) {
          await interaction.reply({ content: "Tu es déjà inscrit à ce giveaway !", ephemeral: true });
        } else {
          participants.add(interaction.user.id);
          await interaction.reply({ content: `🎉 Tu es inscrit au giveaway ! (**${participants.size}** participants)`, ephemeral: true });
        }
        return;
      }
    }
  });

  console.log("⚡ Interaction handler chargé.");
}
