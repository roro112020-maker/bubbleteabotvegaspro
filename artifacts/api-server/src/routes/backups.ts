import { Router } from "express";
import { db } from "@workspace/db";
import { backupsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { GetBackupsParams, DeleteBackupParams } from "@workspace/api-zod";

const router = Router();

router.get("/guilds/:guildId/backups", async (req, res) => {
  const { guildId } = GetBackupsParams.parse(req.params);

  const backups = await db
    .select({
      id: backupsTable.id,
      guildId: backupsTable.guildId,
      createdBy: backupsTable.createdBy,
      createdAt: backupsTable.createdAt,
    })
    .from(backupsTable)
    .where(eq(backupsTable.guildId, guildId))
    .orderBy(desc(backupsTable.createdAt));

  res.json(backups.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() })));
});

router.delete("/guilds/:guildId/backups/:backupId", async (req, res) => {
  const { guildId, backupId } = DeleteBackupParams.parse(req.params);

  const result = await db
    .delete(backupsTable)
    .where(and(eq(backupsTable.id, backupId), eq(backupsTable.guildId, guildId)))
    .returning();

  if (result.length === 0) {
    res.status(404).json({ error: "Backup not found" });
    return;
  }

  res.status(204).send();
});

export default router;
