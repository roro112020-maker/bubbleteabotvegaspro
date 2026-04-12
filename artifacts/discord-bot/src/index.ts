import { Client, GatewayIntentBits, Partials, Collection, REST, Routes } from "discord.js";
import { registerCommands } from "./commands/index.js";
import { setupEvents } from "./events/index.js";
import { startAutoBackup } from "./systems/backup.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember],
});

(client as any).commands = new Collection();

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error("DISCORD_BOT_TOKEN is not set");
  process.exit(1);
}

async function main() {
  const commands = registerCommands(client);

  const rest = new REST({ version: "10" }).setToken(token!);

  try {
    console.log("Enregistrement des commandes slash...");
    const commandData = commands.map((cmd) => cmd.data.toJSON());
    await rest.put(Routes.applicationCommands(client.application?.id ?? (await getAppId(rest))), {
      body: commandData,
    });
    console.log(`${commandData.length} commandes enregistrées avec succès.`);
  } catch (error) {
    console.error("Erreur lors de l'enregistrement des commandes:", error);
  }

  setupEvents(client);

  client.once("ready", () => {
    console.log(`✅ Bot connecté en tant que ${client.user?.tag}`);
    console.log(`📊 Serveurs: ${client.guilds.cache.size}`);
    startAutoBackup(client);
  });

  await client.login(token);
}

async function getAppId(rest: REST): Promise<string> {
  const app = (await rest.get(Routes.currentApplication())) as any;
  return app.id;
}

main().catch(console.error);
