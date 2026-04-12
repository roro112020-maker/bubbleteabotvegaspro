import { Router } from "express";
import { db } from "@workspace/db";
import { ticketsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GetTicketsParams, GetTicketsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/guilds/:guildId/tickets", async (req, res) => {
  const { guildId } = GetTicketsParams.parse(req.params);
  const { closed } = GetTicketsQueryParams.parse(req.query);

  let query = db.select().from(ticketsTable).where(eq(ticketsTable.guildId, guildId));

  if (closed !== undefined) {
    query = db.select().from(ticketsTable).where(
      and(eq(ticketsTable.guildId, guildId), eq(ticketsTable.closed, closed))
    );
  }

  const tickets = await query;

  res.json(
    tickets.map((t) => ({
      ...t,
      createdAt: t.createdAt.toISOString(),
      closedAt: t.closedAt ? t.closedAt.toISOString() : null,
    })),
  );
});

export default router;
