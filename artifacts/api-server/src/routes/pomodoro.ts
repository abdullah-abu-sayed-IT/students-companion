import { Router, type IRouter } from "express";
import { db, pomodoroSessionsTable } from "@workspace/db";
import {
  ListPomodoroSessionsResponse,
  CreatePomodoroSessionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/pomodoro", async (_req, res): Promise<void> => {
  const sessions = await db.select().from(pomodoroSessionsTable).orderBy(pomodoroSessionsTable.createdAt);
  res.json(ListPomodoroSessionsResponse.parse(sessions.map(s => ({ ...s, createdAt: s.createdAt.toISOString() }))));
});

router.post("/pomodoro", async (req, res): Promise<void> => {
  const parsed = CreatePomodoroSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [session] = await db.insert(pomodoroSessionsTable).values({
    duration: parsed.data.duration,
    label: parsed.data.label ?? null,
  }).returning();

  res.status(201).json({ ...session, createdAt: session.createdAt.toISOString() });
});

export default router;
