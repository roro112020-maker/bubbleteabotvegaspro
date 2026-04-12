import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from "discord.js";
import { db } from "@workspace/db";
import { ticketsTable, guildSettingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { successEmbed, errorEmbed, infoEmbed } from "../../utils/embeds.js";
import { sendLog } from "../../utils/logger.js";

export const data = new SlashCommandBuilder()
  .setName("ticket")
  .setDescription("Systeme de tickets")
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Creer un nouveau ticket")
      .addStringOption((opt) => opt.setName("sujet").setDescription("Le sujet du ticket").setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName("close").setDescription("Fermer le ticket actuel"))
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Ajouter un membre au ticket")
      .addUserOption((opt) => opt.setName("membre").setDescription("Le membre a ajouter").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("remove")
      .setDescription("Retirer un membre du ticket")
      .addUserOption((opt) => opt.setName("membre").setDescription("Le membre a retirer").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("panel")
      .setDescription("Envoyer le panneau de creation de tickets dans ce salon")
      .addStringOption((opt) => opt.setName("message").setDescription("Message du panneau").setRequired(false)),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  const subcommand = interaction.options.getSubcommand();
  const guildId = interaction.guildId!;

  switch (subcommand) {
    case "create": {
      const subject = interaction.options.getString("sujet") ?? "Support";
      await createTicket(interaction, guildId, subject);
      break;
    }

    case "close": {
      await closeTicket(interaction, guildId);
      break;
    }

    case "add": {
      const target = interaction.options.getUser("membre", true);
      const channel = interaction.channel as TextChannel;

      const ticket = await db
        .select()
        .from(ticketsTable)
        .where(and(eq(ticketsTable.channelId, channel.id), eq(ticketsTable.closed, false)));

      if (ticket.length === 0) {
        return interaction.reply({
          embeds: [errorEmbed("Erreur", "Ce salon n'est pas un ticket actif.")],
          ephemeral: true,
        });
      }

      await channel.permissionOverwrites.edit(target.id, {
        ViewChannel: true,
        SendMessages: true,
      });

      await interaction.reply({
        embeds: [successEmbed("Membre ajoute", `<@${target.id}> a ete ajoute au ticket.`)],
      });
      break;
    }

    case "remove": {
      const target = interaction.options.getUser("membre", true);
      const channel = interaction.channel as TextChannel;

      const ticket = await db
        .select()
        .from(ticketsTable)
        .where(and(eq(ticketsTable.channelId, channel.id), eq(ticketsTable.closed, false)));

      if (ticket.length === 0) {
        return interaction.reply({
          embeds: [errorEmbed("Erreur", "Ce salon n'est pas un ticket actif.")],
          ephemeral: true,
        });
      }

      await channel.permissionOverwrites.edit(target.id, {
        ViewChannel: false,
        SendMessages: false,
      });

      await interaction.reply({
        embeds: [successEmbed("Membre retire", `<@${target.id}> a ete retire du ticket.`)],
      });
      break;
    }

    case "panel": {
      const member = interaction.guild?.members.cache.get(interaction.user.id);
      if (!member?.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
          embeds: [errorEmbed("Erreur", "Seuls les administrateurs peuvent utiliser cette commande.")],
          ephemeral: true,
        });
      }

      const message =
        interaction.options.getString("message") ?? "Cliquez sur le bouton ci-dessous pour creer un ticket de support.";

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("create_ticket").setLabel("Creer un ticket").setStyle(ButtonStyle.Primary).setEmoji("🎫"),
      );

      await (interaction.channel as TextChannel).send({
        embeds: [infoEmbed("Systeme de Tickets", message)],
        components: [row],
      });

      await interaction.reply({
        embeds: [successEmbed("Panneau envoye", "Le panneau de tickets a ete envoye dans ce salon.")],
        ephemeral: true,
      });
      break;
    }
  }
}

export async function createTicket(
  interaction: ChatInputCommandInteraction | any,
  guildId: string,
  subject: string,
) {
  const userId = interaction.user?.id ?? interaction.user?.id;
  const guild = interaction.guild;

  const [settings] = await db
    .select()
    .from(guildSettingsTable)
    .where(eq(guildSettingsTable.guildId, guildId));

  const existingTickets = await db
    .select()
    .from(ticketsTable)
    .where(and(eq(ticketsTable.userId, userId), eq(ticketsTable.guildId, guildId), eq(ticketsTable.closed, false)));

  if (existingTickets.length >= 3) {
    const msg = {
      embeds: [errorEmbed("Limite atteinte", "Tu as deja 3 tickets ouverts. Ferme-en un avant d'en creer un nouveau.")],
      ephemeral: true,
    };
    if (interaction.reply) return interaction.reply(msg);
    return;
  }

  const channel = await guild?.channels.create({
    name: `ticket-${interaction.user?.username ?? "user"}-${Date.now().toString(36)}`,
    type: ChannelType.GuildText,
    parent: settings?.ticketCategoryId ?? undefined,
    permissionOverwrites: [
      { id: guildId, deny: [PermissionFlagsBits.ViewChannel] },
      { id: userId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      ...(guild?.members.me ? [{ id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] as any }] : []),
    ],
  });

  if (!channel) {
    const msg = { embeds: [errorEmbed("Erreur", "Impossible de creer le salon du ticket.")], ephemeral: true };
    if (interaction.reply) return interaction.reply(msg);
    return;
  }

  await db.insert(ticketsTable).values({
    channelId: channel.id,
    guildId,
    userId,
    subject,
  });

  const closeRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("close_ticket").setLabel("Fermer le ticket").setStyle(ButtonStyle.Danger).setEmoji("🔒"),
  );

  await channel.send({
    embeds: [
      infoEmbed(
        `Ticket - ${subject}`,
        `Bienvenue <@${userId}> !\n\nUn membre du staff va te repondre bientot.\n**Sujet:** ${subject}`,
      ),
    ],
    components: [closeRow],
  });

  const msg = {
    embeds: [successEmbed("Ticket cree", `Ton ticket a ete cree: <#${channel.id}>`)],
    ephemeral: true,
  };
  if (interaction.reply) await interaction.reply(msg);

  await sendLog(
    interaction.client,
    guildId,
    "Ticket cree",
    `**Par:** <@${userId}>\n**Sujet:** ${subject}\n**Salon:** <#${channel.id}>`,
  );
}

async function closeTicket(interaction: ChatInputCommandInteraction, guildId: string) {
  const channel = interaction.channel as TextChannel;

  const ticket = await db
    .select()
    .from(ticketsTable)
    .where(and(eq(ticketsTable.channelId, channel.id), eq(ticketsTable.closed, false)));

  if (ticket.length === 0) {
    return interaction.reply({
      embeds: [errorEmbed("Erreur", "Ce salon n'est pas un ticket actif.")],
      ephemeral: true,
    });
  }

  await db
    .update(ticketsTable)
    .set({ closed: true, closedAt: new Date() })
    .where(eq(ticketsTable.channelId, channel.id));

  await interaction.reply({
    embeds: [infoEmbed("Ticket ferme", "Ce ticket sera supprime dans 5 secondes...")],
  });

  await sendLog(
    interaction.client,
    guildId,
    "Ticket ferme",
    `**Par:** ${interaction.user.tag}\n**Salon:** #${channel.name}`,
  );

  setTimeout(async () => {
    try {
      await channel.delete("Ticket ferme");
    } catch {}
  }, 5000);
}
