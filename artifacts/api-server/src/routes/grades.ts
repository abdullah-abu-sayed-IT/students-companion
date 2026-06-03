import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, gradesTable } from "@workspace/db";
import {
  ListGradesResponse,
  CreateGradeBody,
  UpdateGradeParams,
  UpdateGradeBody,
  UpdateGradeResponse,
  DeleteGradeParams,
  GetGpaResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/grades/gpa", async (_req, res): Promise<void> => {
  const grades = await db.select().from(gradesTable);

  if (grades.length === 0) {
    res.json(GetGpaResponse.parse({ gpa: 0, totalSubjects: 0, averageScore: 0, bySubject: [] }));
    return;
  }

  const subjectMap = new Map<string, { totalScore: number; totalMax: number; count: number }>();
  for (const grade of grades) {
    const existing = subjectMap.get(grade.subject) ?? { totalScore: 0, totalMax: 0, count: 0 };
    existing.totalScore += grade.score;
    existing.totalMax += grade.maxScore;
    existing.count += 1;
    subjectMap.set(grade.subject, existing);
  }

  const bySubject = Array.from(subjectMap.entries()).map(([subject, data]) => ({
    subject,
    average: Math.round((data.totalScore / data.totalMax) * 100 * 10) / 10,
  }));

  const overallAvg = grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) / grades.length;
  const gpa = Math.round((overallAvg / 25) * 10) / 10;

  res.json(GetGpaResponse.parse({
    gpa: Math.min(gpa, 4.0),
    totalSubjects: subjectMap.size,
    averageScore: Math.round(overallAvg * 10) / 10,
    bySubject,
  }));
});

router.get("/grades", async (_req, res): Promise<void> => {
  const grades = await db.select().from(gradesTable).orderBy(gradesTable.createdAt);
  res.json(ListGradesResponse.parse(grades.map(g => ({ ...g, createdAt: g.createdAt.toISOString() }))));
});

router.post("/grades", async (req, res): Promise<void> => {
  const parsed = CreateGradeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [grade] = await db.insert(gradesTable).values({
    subject: parsed.data.subject,
    assessmentName: parsed.data.assessmentName,
    score: parsed.data.score,
    maxScore: parsed.data.maxScore,
    weight: parsed.data.weight ?? null,
    semester: parsed.data.semester ?? null,
  }).returning();

  res.status(201).json({ ...grade, createdAt: grade.createdAt.toISOString() });
});

router.patch("/grades/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateGradeParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateGradeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.subject !== undefined) updateData.subject = parsed.data.subject;
  if (parsed.data.assessmentName !== undefined) updateData.assessmentName = parsed.data.assessmentName;
  if (parsed.data.score !== undefined) updateData.score = parsed.data.score;
  if (parsed.data.maxScore !== undefined) updateData.maxScore = parsed.data.maxScore;
  if (parsed.data.weight !== undefined) updateData.weight = parsed.data.weight;
  if (parsed.data.semester !== undefined) updateData.semester = parsed.data.semester;

  const [grade] = await db.update(gradesTable).set(updateData).where(eq(gradesTable.id, params.data.id)).returning();
  if (!grade) {
    res.status(404).json({ error: "Grade not found" });
    return;
  }

  res.json(UpdateGradeResponse.parse({ ...grade, createdAt: grade.createdAt.toISOString() }));
});

router.delete("/grades/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteGradeParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [grade] = await db.delete(gradesTable).where(eq(gradesTable.id, params.data.id)).returning();
  if (!grade) {
    res.status(404).json({ error: "Grade not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
