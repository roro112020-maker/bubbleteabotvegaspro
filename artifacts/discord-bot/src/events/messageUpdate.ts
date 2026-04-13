import { Client, Message, PartialMessage } from "discord.js";
import { setEditSnipe } from "../systems/snipe.js";
import { sendLog } from "../systems/logging.js";

export function setupMessageUpdateHandler(client: Client) {
  client.on("messageUpdate", async (oldMessage: Message | PartialMessage, newMessage: Message | PartialMessage) => {
    if (!oldMessage.guild || oldMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;

    // Cache for editsnipe
    if (oldMessage.content) {
      setEditSnipe(newMessage as Message, oldMessage.content);
    }

    // Log the edit
    await sendLog(
      client,
      oldMessage.guild!.id,
      "✏️ Message édité",
      [
        `**Auteur:** ${oldMessage.author?.tag} (<@${oldMessage.author?.id}>)`,
        `**Salon:** <#${oldMessage.channelId}>`,
        `**Avant:** ${(oldMessage.content ?? "").slice(0, 450) || "…"}`,
        `**Après:** ${(newMessage.content ?? "").slice(0, 450) || "…"}`,
      ].join("\n"),
      "message",
    );
  });

  console.log("✏️ MessageUpdate handler chargé.");
}
