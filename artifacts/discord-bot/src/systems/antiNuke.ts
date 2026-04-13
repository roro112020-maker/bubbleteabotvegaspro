import { Client, AuditLogEvent, GuildChannel, Role } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sendLog } from "./logging.js";

const actionTracker = new Map<string, { count: number; firstAction: number }>();

function trackAction(userId: string, guildId: string, threshold: number, windowMs: number): boolean {
  const key = `${userId}-${guildId}`;
  const now = Date.now();
  const existing = actionTracker.get(key);

  if (!existing || now - existing.firstAction > windowMs) {
    actionTracker.set(key, { count: 1, firstAction: now });
    return false;
  }

  existing.count++;
  if (existing.count >= threshold) {
    actionTracker.delete(key);
    return true;
  }

  return false;
}

async function getAntiNukeSettings(guildId: string) {
  const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
  return {
    enabled: settings?.antiNuke ?? true,
    threshold: settings?.nukeThreshold ?? 3,
    window: (settings?.nukeWindow ?? 10) * 1000,
  };
}

async function punishNuker(client: Client, guildId: string, userId: string, action: string) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;

  try {
    const member = guild.members.cache.get(userId);
    if (member && member.bannable && !member.permissions.has("Administrator")) {
      await member.ban({ reason: `Anti-Nuke: ${action} en masse detecte` });
      await sendLog(
        client,
        guildId,
        "Anti-Nuke - Utilisateur banni",
        `**Utilisateur:** <@${userId}> (${userId})\n**Action detectee:** ${action}\n**Mesure:** Banni automatiquement`,
      );
    } else {
      const roles = member?.roles.cache.filter((r) => r.id !== guildId);
      if (roles) {
        for (const [, role] of roles) {
          try {
            await member?.roles.remove(role, "Anti-Nuke: retrait des roles");
          } catch {}
        }
      }
      await sendLog(
        client,
        guildId,
        "Anti-Nuke - Roles retires",
        `**Utilisateur:** <@${userId}> (${userId})\n**Action detectee:** ${action}\n**Mesure:** Tous les roles retires`,
      );
    }
  } catch (err) {
    console.error("Anti-nuke punish error:", err);
  }
}

export function setupAntiNuke(client: Client) {
  client.on("channelDelete", async (channel) => {
    const guildChannel = channel as GuildChannel;
    if (!guildChannel.guild) return;
    const { enabled, threshold, window } = await getAntiNukeSettings(guildChannel.guild.id);
    if (!enabled) return;
    try {
      const logs = await guildChannel.guild.fetchAuditLogs({ type: AuditLogEvent.ChannelDelete, limit: 1 });
      const entry = logs.entries.first();
      if (!entry?.executor || entry.executor.bot) return;
      if (trackAction(entry.executor.id, guildChannel.guild.id, threshold, window)) {
        await punishNuker(client, guildChannel.guild.id, entry.executor.id, "Suppression de salons");
      }
    } catch {}
  });

  client.on("roleDelete", async (role: Role) => {
    if (!role.guild) return;
    const { enabled, threshold, window } = await getAntiNukeSettings(role.guild.id);
    if (!enabled) return;
    try {
      const logs = await role.guild.fetchAuditLogs({ type: AuditLogEvent.RoleDelete, limit: 1 });
      const entry = logs.entries.first();
      if (!entry?.executor || entry.executor.bot) return;
      if (trackAction(entry.executor.id, role.guild.id, threshold, window)) {
        await punishNuker(client, role.guild.id, entry.executor.id, "Suppression de rôles");
      }
    } catch {}
  });

  client.on("guildBanAdd", async (ban) => {
    const { enabled, threshold, window } = await getAntiNukeSettings(ban.guild.id);
    if (!enabled) return;
    try {
      const logs = await ban.guild.fetchAuditLogs({ type: AuditLogEvent.MemberBanAdd, limit: 1 });
      const entry = logs.entries.first();
      if (!entry?.executor || entry.executor.bot) return;
      if (trackAction(entry.executor.id, ban.guild.id, threshold, window)) {
        await punishNuker(client, ban.guild.id, entry.executor.id, "Bans en masse");
        try { await ban.guild.members.unban(ban.user.id, "Anti-Nuke: restauration automatique"); } catch {}
      }
    } catch {}
  });

  client.on("guildMemberRemove", async (member) => {
    const { enabled, threshold, window } = await getAntiNukeSettings(member.guild.id);
    if (!enabled) return;
    try {
      const logs = await member.guild.fetchAuditLogs({ type: AuditLogEvent.MemberKick, limit: 1 });
      const entry = logs.entries.first();
      if (!entry?.executor || entry.executor.bot) return;
      if (entry.target?.id !== member.id) return;
      if (trackAction(entry.executor.id, member.guild.id, threshold, window)) {
        await punishNuker(client, member.guild.id, entry.executor.id, "Kicks en masse");
      }
    } catch {}
  });

  console.log("🛡️ Anti-Nuke chargé (seuils configurables).");
}
