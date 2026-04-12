import { Client, GuildMember } from "discord.js";
import { db } from "@workspace/db";
import { blacklistTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sendLog } from "../utils/logger.js";

export function setupMemberJoinHandler(client: Client) {
  client.on("guildMemberAdd", async (member: GuildMember) => {
    try {
      const blacklisted = await db
        .select()
        .from(blacklistTable)
        .where(
          and(eq(blacklistTable.userId, member.id), eq(blacklistTable.guildId, member.guild.id)),
        );

      if (blacklisted.length > 0) {
        const entry = blacklisted[0];
        try {
          await member.ban({ reason: `Blackliste: ${entry.reason}` });
          await sendLog(
            client,
            member.guild.id,
            "Blacklist - Membre auto-banni",
            `**Utilisateur:** ${member.user.tag} (${member.id})\n**Raison originale:** ${entry.reason}`,
          );
        } catch {
          console.error(`Impossible de bannir le membre blackliste ${member.user.tag}`);
        }
      }
    } catch (err) {
      console.error("Erreur verification blacklist:", err);
    }
  });
}
