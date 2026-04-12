import { Client } from "discord.js";
import { setupInteractionHandler } from "./interactionCreate.js";
import { setupMemberJoinHandler } from "./guildMemberAdd.js";
import { setupAntiNuke } from "../systems/antiNuke.js";
import { setupAntiRaid } from "../systems/antiRaid.js";

export function setupEvents(client: Client) {
  setupInteractionHandler(client);
  setupMemberJoinHandler(client);
  setupAntiNuke(client);
  setupAntiRaid(client);
}
