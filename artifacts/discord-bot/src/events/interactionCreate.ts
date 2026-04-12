import { Client, Interaction, Collection } from "discord.js";
import { errorEmbed } from "../utils/embeds.js";
import { createTicket } from "../commands/tickets/ticket.js";
import { db } from "@workspace/db";
import { ticketsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export function setupInteractionHandler(client: Client) {
  client.on("interactionCreate", async (interaction: Interaction) => {
    if (interaction.isChatInputCommand()) {
      const commands = (client as any).commands as Collection<string, any>;
      const command = commands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (error) {
        console.error(`Erreur commande ${interaction.commandName}:`, error);
        const reply = {
          embeds: [errorEmbed("Erreur", "Une erreur est survenue lors de l'execution de cette commande.")],
          ephemeral: true,
        };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(reply);
        } else {
          await interaction.reply(reply);
        }
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === "create_ticket") {
        await createTicket(interaction as any, interaction.guildId!, "Support");
      }

      if (interaction.customId === "close_ticket") {
        const channel = interaction.channel;
        if (!channel) return;

        const ticket = await db
          .select()
          .from(ticketsTable)
          .where(and(eq(ticketsTable.channelId, channel.id), eq(ticketsTable.closed, false)));

        if (ticket.length === 0) {
          await interaction.reply({
            embeds: [errorEmbed("Erreur", "Ce salon n'est pas un ticket actif.")],
            ephemeral: true,
          });
          return;
        }

        await db
          .update(ticketsTable)
          .set({ closed: true, closedAt: new Date() })
          .where(eq(ticketsTable.channelId, channel.id));

        await interaction.reply({
          embeds: [errorEmbed("Ticket ferme", "Ce ticket sera supprime dans 5 secondes...")],
        });

        setTimeout(async () => {
          try {
            await channel.delete();
          } catch {}
        }, 5000);
      }
    }
  });
}
