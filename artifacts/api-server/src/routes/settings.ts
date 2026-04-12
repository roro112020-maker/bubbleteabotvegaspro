import { Router } from "express";
import { db } from "@workspace/db";
import { guildSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetGuildSettingsParams, UpdateGuildSettingsParams, UpdateGuildSettingsBody } from "@workspace/api-zod";

const router = Router();

async function getOrCreateSettings(guildId: string) {
  let [settings] = await db
    .select()
    .from(guildSettingsTable)
    .where(eq(guildSettingsTable.guildId, guildId));

  if (!settings) {
    [settings] = await db
      .insert(guildSettingsTable)
      .values({ guildId })
      .returning();
  }

  return settings;
}

router.get("/guilds/:guildId/settings", async (req, res) => {
  const { guildId } = GetGuildSettingsParams.parse(req.params);
  const settings = await getOrCreateSettings(guildId);
  res.json(settings);
});

router.put("/guilds/:guildId/settings", async (req, res) => {
  const { guildId } = UpdateGuildSettingsParams.parse(req.params);
  const body = UpdateGuildSettingsBody.parse(req.body);

  await getOrCreateSettings(guildId);

  const [updated] = await db
    .update(guildSettingsTable)
    .set(body)
    .where(eq(guildSettingsTable.guildId, guildId))
    .returning();

  res.json(updated);
});

export default router;
