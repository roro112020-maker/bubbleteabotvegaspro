import { Client, GuildMember } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sendLog } from "../utils/logger.js";

const joinTracker = new Map<string, { members: string[]; firstJoin: number }>();

export function setupAntiRaid(client: Client) {
  client.on("guildMemberAdd", async (member: GuildMember) => {
    const guildId = member.guild.id;

    try {
      const [settings] = await db
        .select()
        .from(guildSettingsTable)
        .where(eq(guildSettingsTable.guildId, guildId));

      if (!settings?.antiRaid) return;

      const threshold = settings.raidThreshold;
      const timeWindow = settings.raidTimeWindow * 1000;
      const now = Date.now();

      const existing = joinTracker.get(guildId);

      if (!existing || now - existing.firstJoin > timeWindow) {
        joinTracker.set(guildId, { members: [member.id], firstJoin: now });
        return;
      }

      existing.members.push(member.id);

      if (existing.members.length >= threshold) {
        console.log(`Raid detecte sur ${member.guild.name}! ${existing.members.length} joins en ${timeWindow / 1000}s`);

        await sendLog(
          client,
          guildId,
          "Anti-Raid - Raid detecte !",
          `**${existing.members.length} membres** ont rejoint en moins de **${timeWindow / 1000} secondes**.\n\nAction: Kick automatique des comptes suspects.`,
        );

        for (const memberId of existing.members) {
          try {
            const raidMember = member.guild.members.cache.get(memberId);
            if (raidMember?.kickable) {
              const accountAge = Date.now() - (raidMember.user.createdAt?.getTime() ?? 0);
              const isNewAccount = accountAge < 7 * 24 * 60 * 60 * 1000;

              if (isNewAccount) {
                await raidMember.kick("Anti-Raid: compte suspect (nouveau compte)");
              }
            }
          } catch {}
        }

        joinTracker.delete(guildId);
      }
    } catch (err) {
      console.error("Anti-raid error:", err);
    }
  });

  console.log("Anti-Raid systeme charge.");
}
