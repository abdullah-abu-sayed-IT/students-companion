import { Router, type IRouter } from "express";
import { eq, and, lt, gte, lte, sql } from "drizzle-orm";
import { db, tasksTable, assignmentsTable, classesTable, pomodoroSessionsTable, gradesTable } from "@workspace/db";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const todayDow = (today.getDay() + 6) % 7; // Convert JS 0=Sun to 0=Mon
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const sevenDaysStr = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const [pendingTasks, completedTodayTasks, upcomingAssignments, overdueAssignments, todayClasses, pomodoroToday, grades] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(tasksTable).where(eq(tasksTable.completed, false)),
    db.select({ count: sql<number>`count(*)` }).from(tasksTable).where(and(
      eq(tasksTable.completed, true),
    )),
    db.select({ count: sql<number>`count(*)` }).from(assignmentsTable).where(and(
      gte(assignmentsTable.dueDate, todayStr),
      lte(assignmentsTable.dueDate, sevenDaysStr),
    )),
    db.select({ count: sql<number>`count(*)` }).from(assignmentsTable).where(and(
      lt(assignmentsTable.dueDate, todayStr),
      eq(assignmentsTable.status, "pending"),
    )),
    db.select({ count: sql<number>`count(*)` }).from(classesTable).where(eq(classesTable.dayOfWeek, todayDow)),
    db.select({ count: sql<number>`count(*)` }).from(pomodoroSessionsTable),
    db.select().from(gradesTable),
  ]);

  const overallAvg = grades.length > 0
    ? grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) / grades.length
    : 0;
  const gpa = grades.length > 0 ? Math.min(Math.round((overallAvg / 25) * 10) / 10, 4.0) : 0;

  res.json(GetDashboardSummaryResponse.parse({
    pendingTasks: Number(pendingTasks[0]?.count ?? 0),
    completedTasksToday: Number(completedTodayTasks[0]?.count ?? 0),
    upcomingAssignments: Number(upcomingAssignments[0]?.count ?? 0),
    overdueAssignments: Number(overdueAssignments[0]?.count ?? 0),
    gpa,
    pomodoroSessionsToday: Number(pomodoroToday[0]?.count ?? 0),
    todayClasses: Number(todayClasses[0]?.count ?? 0),
  }));
});

export default router;
