import { Client } from "discord.js";
import { setupInteractionHandler } from "./interactionCreate.js";
import { setupMemberJoinHandler } from "./guildMemberAdd.js";
import { setupAntiNuke } from "../systems/antiNuke.js";
import { setupAntiRaid } from "../systems/antiRaid.js";
import { setupMessageCreateHandler } from "./messageCreate.js";
import { setupMessageDeleteHandler } from "./messageDelete.js";
import { setupMessageUpdateHandler } from "./messageUpdate.js";

export function setupEvents(client: Client) {
  setupInteractionHandler(client);
  setupMemberJoinHandler(client);
  setupAntiNuke(client);
  setupAntiRaid(client);
  setupMessageCreateHandler(client);
  setupMessageDeleteHandler(client);
  setupMessageUpdateHandler(client);
}
