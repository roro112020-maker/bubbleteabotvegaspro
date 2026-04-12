import { Client, Collection } from "discord.js";

import * as ban from "./moderation/ban.js";
import * as kick from "./moderation/kick.js";
import * as unban from "./moderation/unban.js";
import * as clear from "./moderation/clear.js";
import * as blacklist from "./blacklist/blacklist.js";
import * as ticket from "./tickets/ticket.js";
import * as backup from "../systems/backup.js";
import * as settings from "./settings/settings.js";
import * as serverinfo from "./info/serverinfo.js";
import * as userinfo from "./info/userinfo.js";
import * as help from "./info/help.js";

const commands = [ban, kick, unban, clear, blacklist, ticket, backup, settings, serverinfo, userinfo, help];

export function registerCommands(client: Client) {
  const collection = (client as any).commands as Collection<string, any>;

  for (const command of commands) {
    collection.set(command.data.name, command);
  }

  return commands;
}
