import { Message } from "discord.js";

interface SnipeData {
  content: string;
  authorId: string;
  authorTag: string;
  authorAvatar: string | null;
  channelId: string;
  deletedAt: Date;
  attachments: string[];
}

// Cache: `${channelId}-${userId}` -> SnipeData (dernier message supprimé par utilisateur par salon)
const snipeCache = new Map<string, SnipeData>();

export function setSnipe(message: Message) {
  if (!message.guild || message.author.bot) return;

  const key = `${message.channelId}-${message.author.id}`;
  snipeCache.set(key, {
    content: message.content || "[Pas de contenu textuel]",
    authorId: message.author.id,
    authorTag: message.author.tag,
    authorAvatar: message.author.displayAvatarURL(),
    channelId: message.channelId,
    deletedAt: new Date(),
    attachments: message.attachments.map((a) => a.url),
  });
}

// Récupère le dernier message supprimé d'un utilisateur dans un salon
export function getSnipe(channelId: string, userId: string): SnipeData | undefined {
  return snipeCache.get(`${channelId}-${userId}`);
}
