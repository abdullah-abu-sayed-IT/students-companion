import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gradesTable = pgTable("grades", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  assessmentName: text("assessment_name").notNull(),
  score: real("score").notNull(),
  maxScore: real("max_score").notNull(),
  weight: real("weight"),
  semester: text("semester"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGradeSchema = createInsertSchema(gradesTable).omit({ id: true, createdAt: true });
export type InsertGrade = z.infer<typeof insertGradeSchema>;
export type Grade = typeof gradesTable.$inferSelect;
