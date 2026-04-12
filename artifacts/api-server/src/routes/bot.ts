import { Router } from "express";
import { db } from "@workspace/db";
import {
  blacklistTable,
  ticketsTable,
  backupsTable,
  guildSettingsTable,
} from "@workspace/db";
import { count, eq } from "drizzle-orm";

const router = Router();

const BOT_START_TIME = Date.now();

async function fetchDiscordBotInfo() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new Error("DISCORD_BOT_TOKEN not set");

  const res = await fetch("https://discord.com/api/v10/users/@me", {
    headers: { Authorization: `Bot ${token}` },
  });

  if (!res.ok) throw new Error(`Discord API error: ${res.status}`);
  return res.json() as Promise<{ id: string; username: string; discriminator: string; global_name?: string }>;
}

async function fetchDiscordGuilds() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return [];

  const res = await fetch("https://discord.com/api/v10/users/@me/guilds", {
    headers: { Authorization: `Bot ${token}` },
  });

  if (!res.ok) return [];
  return res.json() as Promise<Array<{ id: string; name: string; approximate_member_count?: number; icon: string | null }>>;
}

router.get("/bot/status", async (req, res) => {
  try {
    const [botInfo, guilds] = await Promise.allSettled([
      fetchDiscordBotInfo(),
      fetchDiscordGuilds(),
    ]);

    const bot = botInfo.status === "fulfilled" ? botInfo.value : null;
    const guildList = guilds.status === "fulfilled" ? guilds.value : [];

    const tag = bot
      ? bot.global_name ?? `${bot.username}#${bot.discriminator}`
      : "Inconnu";

    res.json({
      online: bot !== null,
      tag,
      guildCount: guildList.length,
      uptime: (Date.now() - BOT_START_TIME) / 1000,
      ping: 0,
      startedAt: new Date(BOT_START_TIME).toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch bot status");
    res.json({
      online: false,
      tag: "Inconnu",
      guildCount: 0,
      uptime: 0,
      ping: 0,
      startedAt: new Date(BOT_START_TIME).toISOString(),
    });
  }
});

router.get("/bot/stats", async (req, res) => {
  try {
    const [blacklistCount, ticketsTotal, openTickets, backupsCount, guildsFromDb] = await Promise.all([
      db.select({ count: count() }).from(blacklistTable),
      db.select({ count: count() }).from(ticketsTable),
      db.select({ count: count() }).from(ticketsTable).where(eq(ticketsTable.closed, false)),
      db.select({ count: count() }).from(backupsTable),
      db.select({ count: count() }).from(guildSettingsTable),
    ]);

    const guilds = await fetchDiscordGuilds().catch(() => []);

    res.json({
      totalBlacklisted: blacklistCount[0].count,
      totalTickets: ticketsTotal[0].count,
      totalOpenTickets: openTickets[0].count,
      totalBackups: backupsCount[0].count,
      totalGuilds: guilds.length || guildsFromDb[0].count,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch bot stats");
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/guilds", async (req, res) => {
  try {
    const guilds = await fetchDiscordGuilds();
    res.json(
      guilds.map((g) => ({
        id: g.id,
        name: g.name,
        memberCount: g.approximate_member_count ?? 0,
        iconUrl: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png` : null,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to fetch guilds");
    res.json([]);
  }
});

export default router;
