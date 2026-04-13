import { Message, TextChannel, EmbedBuilder } from "discord.js";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sendLog } from "./logging.js";

// Spam tracker: userId -> timestamps of recent messages
const spamTracker = new Map<string, number[]>();
const SPAM_LIMIT = 6;
const SPAM_WINDOW = 5000;

// Link pattern
const LINK_REGEX = /https?:\/\/[^\s]+/gi;
const INVITE_REGEX = /(discord\.gg|discord\.com\/invite|dsc\.gg)\/[a-z0-9-]+/gi;

async function getSettings(guildId: string) {
  const [settings] = await db.select().from(guildSettingsTable).where(eq(guildSettingsTable.guildId, guildId));
  return settings;
}

async function warnUser(message: Message, reason: string) {
  try {
    const warn = new EmbedBuilder().setColor(0xf39c12).setTitle("⚠️ Auto-Modération").setDescription(reason).setTimestamp();

    const reply = await message.channel.send({ content: `<@${message.author.id}>`, embeds: [warn] });
    setTimeout(() => reply.delete().catch(() => {}), 5000);
    await message.delete().catch(() => {});

    await sendLog(message.client, message.guildId!, "🛡️ Auto-Mod", `**Utilisateur:** <@${message.author.id}>\n**Raison:** ${reason}\n**Salon:** <#${message.channelId}>`, "mod");
  } catch {}
}

export async function handleAutoMod(message: Message): Promise<boolean> {
  if (!message.guild || message.author.bot) return false;

  const member = message.guild.members.cache.get(message.author.id);
  if (member?.permissions.has("ManageMessages")) return false;

  let settings;
  try {
    settings = await getSettings(message.guildId!);
  } catch {
    return false;
  }

  if (!settings) return false;

  // ── Anti-Spam ──────────────────────────────────────────────
  if (settings.antiSpam) {
    const now = Date.now();
    const key = `${message.guildId}-${message.author.id}`;
    const timestamps = (spamTracker.get(key) ?? []).filter((t) => now - t < SPAM_WINDOW);
    timestamps.push(now);
    spamTracker.set(key, timestamps);

    if (timestamps.length >= SPAM_LIMIT) {
      spamTracker.delete(key);
      await warnUser(message, `Tu envoies des messages trop rapidement. Merci de ralentir.`);
      // Timeout for 30s
      try {
        await member?.timeout(30_000, "Anti-Spam: flood détecté");
      } catch {}
      return true;
    }
  }

  // ── Anti-Invite ────────────────────────────────────────────
  if (settings.antiInvite && INVITE_REGEX.test(message.content)) {
    INVITE_REGEX.lastIndex = 0;
    await warnUser(message, "Les invitations Discord ne sont pas autorisées dans ce serveur.");
    return true;
  }

  // ── Anti-Links ─────────────────────────────────────────────
  if (settings.antiLinks && LINK_REGEX.test(message.content)) {
    LINK_REGEX.lastIndex = 0;
    await warnUser(message, "Les liens ne sont pas autorisés dans ce serveur.");
    return true;
  }

  // ── Bad Words ──────────────────────────────────────────────
  if (settings.badWords) {
    const words = settings.badWords.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    const lowered = message.content.toLowerCase();
    const found = words.find((w) => lowered.includes(w));
    if (found) {
      await warnUser(message, `Ton message contient un mot interdit.`);
      return true;
    }
  }

  return false;
}
