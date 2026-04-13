import { Client, Collection } from "discord.js";

// Moderation
import * as ban from "./moderation/ban.js";
import * as kick from "./moderation/kick.js";
import * as unban from "./moderation/unban.js";
import * as clear from "./moderation/clear.js";
import * as warn from "./moderation/warn.js";
import * as mute from "./moderation/mute.js";
import * as unmute from "./moderation/unmute.js";
import * as lock from "./moderation/lock.js";
import * as slowmode from "./moderation/slowmode.js";

// Tickets
import * as ticket from "./tickets/ticket.js";

// Blacklist
import * as blacklist from "./blacklist/blacklist.js";

// Info
import * as serverinfo from "./info/serverinfo.js";
import * as userinfo from "./info/userinfo.js";
import * as help from "./info/help.js";
import * as snipe from "./info/snipe.js";
import * as avatar from "./info/avatar.js";
import * as rank from "./info/rank.js";

// Fun
import * as eightball from "./fun/eightball.js";
import * as coinflip from "./fun/coinflip.js";
import * as roll from "./fun/roll.js";
import * as joke from "./fun/joke.js";

// Giveaway
import * as giveaway from "./giveaway/giveaway.js";

// Suggestions
import * as suggest from "./suggestions/suggest.js";

// Config
import * as setlogs from "./config/setlogs.js";
import * as welcome from "./config/welcome.js";
import * as automod from "./config/automod.js";
import * as autorole from "./config/autorole.js";
import * as antinuke from "./config/antinuke.js";

// Systems with commands
import * as backup from "../systems/backup.js";
import * as settings from "./settings/settings.js";

const commands = [
  // Moderation
  ban, kick, unban, clear, warn, mute, unmute, lock, slowmode,
  // Tickets
  ticket,
  // Blacklist
  blacklist,
  // Info
  serverinfo, userinfo, help, snipe, avatar, rank,
  // Fun
  eightball, coinflip, roll, joke,
  // Giveaway
  giveaway,
  // Suggestions
  suggest,
  // Config
  setlogs, welcome, automod, autorole, antinuke,
  // Systems
  backup, settings,
];

export function registerCommands(client: Client) {
  const collection = (client as any).commands as Collection<string, any>;

  for (const command of commands) {
    collection.set(command.data.name, command);
  }

  return commands;
}
