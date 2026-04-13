import { Client, Message } from "discord.js";
import { handleAutoMod } from "../systems/autoMod.js";
import { handleXp } from "../systems/xp.js";

export function setupMessageCreateHandler(client: Client) {
  client.on("messageCreate", async (message: Message) => {
    if (!message.guild || message.author.bot) return;

    // Auto-mod runs first — if it triggered, skip XP to avoid rewarding blocked messages
    const blocked = await handleAutoMod(message);
    if (!blocked) {
      await handleXp(message);
    }
  });

  console.log("📨 MessageCreate handler chargé.");
}
