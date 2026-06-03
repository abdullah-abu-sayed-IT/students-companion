import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pomodoroSessionsTable = pgTable("pomodoro_sessions", {
  id: serial("id").primaryKey(),
  duration: integer("duration").notNull(),
  label: text("label"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPomodoroSchema = createInsertSchema(pomodoroSessionsTable).omit({ id: true, createdAt: true });
export type InsertPomodoro = z.infer<typeof insertPomodoroSchema>;
export type PomodoroSession = typeof pomodoroSessionsTable.$inferSelect;
