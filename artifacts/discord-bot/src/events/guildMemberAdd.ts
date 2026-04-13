import { Client, GuildMember } from "discord.js";
import { db } from "@workspace/db";
import { blacklistTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sendLog } from "../systems/logging.js";
import { handleWelcome } from "../systems/welcome.js";

export function setupMemberJoinHandler(client: Client) {
  client.on("guildMemberAdd", async (member: GuildMember) => {
    const guildId = member.guild.id;

    // ── Blacklist enforcement ──────────────────────────────
    try {
      const [blacklisted] = await db
        .select()
        .from(blacklistTable)
        .where(and(eq(blacklistTable.userId, member.user.id), eq(blacklistTable.guildId, guildId)));

      if (blacklisted) {
        await member.ban({ reason: `Utilisateur blacklisté: ${blacklisted.reason}` });
        await sendLog(client, guildId, "🚫 Blacklist — Banni à l'entrée", `**Utilisateur:** ${member.user.tag} (${member.user.id})\n**Raison:** ${blacklisted.reason}`, "mod");
        return;
      }
    } catch {}

    // ── Welcome + Auto-role ────────────────────────────────
    await handleWelcome(member).catch(() => {});

    // ── Join log ───────────────────────────────────────────
    await sendLog(
      client,
      guildId,
      "👋 Nouveau membre",
      `**Utilisateur:** ${member.user.tag} (<@${member.user.id}>)\n**ID:** ${member.user.id}\n**Compte créé:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
      "member",
    );
  });

  console.log("👋 GuildMemberAdd handler chargé.");
}
