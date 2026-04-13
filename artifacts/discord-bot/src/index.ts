import { Client, GatewayIntentBits, Partials, Collection, REST, Routes } from "discord.js";
import { registerCommands } from "./commands/index.js";
import { setupEvents } from "./events/index.js";
import { startAutoBackup } from "./systems/backup.js";
import { restoreGiveaways } from "./systems/giveaway.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember, Partials.Reaction],
});

(client as any).commands = new Collection();

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error("❌ DISCORD_BOT_TOKEN is not set");
  process.exit(1);
}

async function main() {
  const commands = registerCommands(client);

  const rest = new REST({ version: "10" }).setToken(token!);

  try {
    console.log("📋 Enregistrement des commandes slash...");
    const commandData = commands.map((cmd) => cmd.data.toJSON());
    await rest.put(
      Routes.applicationCommands(client.application?.id ?? (await getAppId(rest))),
      { body: commandData },
    );
    console.log(`✅ ${commandData.length} commandes enregistrées.`);
  } catch (error) {
    console.error("❌ Erreur lors de l'enregistrement des commandes:", error);
  }

  setupEvents(client);

  client.once("ready", async () => {
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║   Vegas Protect — Prêt au combat !   ║`);
    console.log(`╚══════════════════════════════════════╝`);
    console.log(`✅ Connecté en tant que: ${client.user?.tag}`);
    console.log(`📊 Serveurs: ${client.guilds.cache.size}`);
    console.log(`👥 Utilisateurs: ${client.users.cache.size}`);

    startAutoBackup(client);
    await restoreGiveaways(client);
  });

  await client.login(token);
}

async function getAppId(rest: REST): Promise<string> {
  const app = (await rest.get(Routes.currentApplication())) as any;
  return app.id;
}

main().catch(console.error);
