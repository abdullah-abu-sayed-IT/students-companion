import { Router, type IRouter } from "express";
import { eq, and, gte, lte } from "drizzle-orm";
import { db, assignmentsTable } from "@workspace/db";
import {
  ListAssignmentsQueryParams,
  ListAssignmentsResponse,
  CreateAssignmentBody,
  UpdateAssignmentParams,
  UpdateAssignmentBody,
  UpdateAssignmentResponse,
  DeleteAssignmentParams,
  GetUpcomingAssignmentsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/assignments/upcoming", async (_req, res): Promise<void> => {
  const today = new Date();
  const sevenDays = new Date();
  sevenDays.setDate(today.getDate() + 7);

  const todayStr = today.toISOString().split("T")[0];
  const sevenDaysStr = sevenDays.toISOString().split("T")[0];

  const assignments = await db.select().from(assignmentsTable)
    .where(and(
      gte(assignmentsTable.dueDate, todayStr),
      lte(assignmentsTable.dueDate, sevenDaysStr),
    ))
    .orderBy(assignmentsTable.dueDate);

  res.json(GetUpcomingAssignmentsResponse.parse(assignments.map(a => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }))));
});

router.get("/assignments", async (req, res): Promise<void> => {
  const query = ListAssignmentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const assignments = query.data.status
    ? await db.select().from(assignmentsTable).where(eq(assignmentsTable.status, query.data.status)).orderBy(assignmentsTable.dueDate)
    : await db.select().from(assignmentsTable).orderBy(assignmentsTable.dueDate);

  res.json(ListAssignmentsResponse.parse(assignments.map(a => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }))));
});

router.post("/assignments", async (req, res): Promise<void> => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [assignment] = await db.insert(assignmentsTable).values({
    title: parsed.data.title,
    subject: parsed.data.subject,
    description: parsed.data.description ?? null,
    dueDate: parsed.data.dueDate,
    status: parsed.data.status ?? "pending",
    priority: parsed.data.priority ?? "medium",
  }).returning();

  res.status(201).json({ ...assignment, createdAt: assignment.createdAt.toISOString() });
});

router.patch("/assignments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAssignmentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.subject !== undefined) updateData.subject = parsed.data.subject;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.dueDate !== undefined) updateData.dueDate = parsed.data.dueDate;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;

  const [assignment] = await db.update(assignmentsTable).set(updateData).where(eq(assignmentsTable.id, params.data.id)).returning();
  if (!assignment) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  res.json(UpdateAssignmentResponse.parse({ ...assignment, createdAt: assignment.createdAt.toISOString() }));
});

router.delete("/assignments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAssignmentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [assignment] = await db.delete(assignmentsTable).where(eq(assignmentsTable.id, params.data.id)).returning();
  if (!assignment) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
