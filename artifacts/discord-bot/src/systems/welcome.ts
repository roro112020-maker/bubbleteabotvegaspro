import { Client, GuildMember, TextChannel, EmbedBuilder, GuildChannel } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function handleWelcome(member: GuildMember): Promise<void> {
  const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, member.guild.id));
  if (!settings) return;

  // ── Auto-Role ──────────────────────────────────────────────
  if (settings.autoRoleId) {
    try {
      const role = member.guild.roles.cache.get(settings.autoRoleId);
      if (role) await member.roles.add(role, "Auto-rôle");
    } catch {}
  }

  // ── Welcome Message ────────────────────────────────────────
  if (!settings.welcomeChannelId) return;
  const channel = member.guild.channels.cache.get(settings.welcomeChannelId) as TextChannel;
  if (!channel) return;

  const message =
    (settings.welcomeMessage ?? "Bienvenue sur le serveur, {user} !")
      .replace("{user}", `<@${member.id}>`)
      .replace("{username}", member.user.username)
      .replace("{server}", member.guild.name)
      .replace("{count}", member.guild.memberCount.toString());

  if (settings.welcomeEmbed) {
    const embed = new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle(`👋 Bienvenue sur ${member.guild.name} !`)
      .setDescription(message)
      .setThumbnail(member.user.displayAvatarURL())
      .addFields({ name: "📊 Membre", value: `Tu es le **${member.guild.memberCount}ème** membre !`, inline: true })
      .setTimestamp();

    await channel.send({ embeds: [embed] }).catch(() => {});
  } else {
    await channel.send({ content: message }).catch(() => {});
  }
}

export async function handleLeave(member: GuildMember): Promise<void> {
  const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, member.guild.id));
  if (!settings?.logChannelId) return;

  const channel = member.guild.channels.cache.get(settings.logChannelId) as TextChannel;
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle("👋 Membre parti")
    .setDescription(`**${member.user.tag}** a quitté le serveur.`)
    .setThumbnail(member.user.displayAvatarURL())
    .addFields({ name: "ID", value: member.id, inline: true }, { name: "Membres", value: `${member.guild.memberCount}`, inline: true })
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => {});
}
