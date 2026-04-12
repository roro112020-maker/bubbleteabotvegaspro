import { Router } from "express";
import { db } from "@workspace/db";
import { blacklistTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  GetBlacklistParams,
  AddToBlacklistParams,
  AddToBlacklistBody,
  RemoveFromBlacklistParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/guilds/:guildId/blacklist", async (req, res) => {
  const { guildId } = GetBlacklistParams.parse(req.params);

  const entries = await db
    .select()
    .from(blacklistTable)
    .where(eq(blacklistTable.guildId, guildId));

  res.json(entries.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })));
});

router.post("/guilds/:guildId/blacklist", async (req, res) => {
  const { guildId } = AddToBlacklistParams.parse(req.params);
  const body = AddToBlacklistBody.parse(req.body);

  const existing = await db
    .select()
    .from(blacklistTable)
    .where(and(eq(blacklistTable.userId, body.userId), eq(blacklistTable.guildId, guildId)));

  if (existing.length > 0) {
    res.status(409).json({ error: "User is already blacklisted" });
    return;
  }

  const [entry] = await db
    .insert(blacklistTable)
    .values({ userId: body.userId, guildId, reason: body.reason, addedBy: body.addedBy })
    .returning();

  res.status(201).json({ ...entry, createdAt: entry.createdAt.toISOString() });
});

router.delete("/guilds/:guildId/blacklist/:userId", async (req, res) => {
  const { guildId, userId } = RemoveFromBlacklistParams.parse(req.params);

  const result = await db
    .delete(blacklistTable)
    .where(and(eq(blacklistTable.userId, userId), eq(blacklistTable.guildId, guildId)))
    .returning();

  if (result.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.status(204).send();
});

export default router;
