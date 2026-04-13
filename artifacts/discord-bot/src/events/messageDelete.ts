import { Client, Message, PartialMessage } from "discord.js";
import { setSnipe } from "../systems/snipe.js";
import { sendLog } from "../systems/logging.js";

export function setupMessageDeleteHandler(client: Client) {
  client.on("messageDelete", async (message: Message | PartialMessage) => {
    // Try to fetch partial
    const msg = message.partial ? message : (message as Message);
    if (!msg.guild || msg.author?.bot) return;

    // Cache for snipe command
    if (msg.content || msg.attachments?.size) {
      setSnipe(msg as Message);
    }

    // Log the deletion
    await sendLog(
      client,
      msg.guild!.id,
      "🗑️ Message supprimé",
      [
        `**Auteur:** ${msg.author?.tag ?? "Inconnu"} (<@${msg.author?.id}>)`,
        `**Salon:** <#${msg.channelId}>`,
        msg.content ? `**Contenu:** ${msg.content.slice(0, 900)}` : "",
        msg.attachments?.size ? `**Pièces jointes:** ${msg.attachments.size}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      "message",
    );
  });

  console.log("🗑️ MessageDelete handler chargé.");
}
