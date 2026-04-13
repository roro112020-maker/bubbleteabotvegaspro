import { Message } from "discord.js";

interface SnipeData {
  content: string;
  authorId: string;
  authorTag: string;
  authorAvatar: string | null;
  channelId: string;
  guildId: string;
  deletedAt: Date;
  attachments: string[];
}

// In-memory snipe cache: guildId -> userId -> SnipeData
const snipeCache = new Map<string, SnipeData>();

// Key: channelId
export function setSnipe(message: Message) {
  if (!message.guild || message.author.bot) return;

  snipeCache.set(message.channelId, {
    content: message.content || "[Pas de contenu textuel]",
    authorId: message.author.id,
    authorTag: message.author.tag,
    authorAvatar: message.author.displayAvatarURL(),
    channelId: message.channelId,
    guildId: message.guildId!,
    deletedAt: new Date(),
    attachments: message.attachments.map((a) => a.url),
  });
}

export function getSnipe(channelId: string): SnipeData | undefined {
  return snipeCache.get(channelId);
}

// Key: userId in guild
const editSnipeCache = new Map<string, { before: string; after: string; authorTag: string; channelId: string; editedAt: Date }>();

export function setEditSnipe(message: Message, oldContent: string) {
  if (!message.guild || message.author.bot) return;
  editSnipeCache.set(`${message.guildId}-${message.author.id}`, {
    before: oldContent || "[Vide]",
    after: message.content || "[Vide]",
    authorTag: message.author.tag,
    channelId: message.channelId,
    editedAt: new Date(),
  });
}

export function getEditSnipe(guildId: string, userId: string) {
  return editSnipeCache.get(`${guildId}-${userId}`);
}
