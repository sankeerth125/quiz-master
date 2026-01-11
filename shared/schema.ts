export * from "./models/auth";
import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

// === TABLE DEFINITIONS ===
// Note: users table is defined in ./models/auth.ts and exported from there

export const namespaces = pgTable("namespaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mockSets = pgTable("mock_sets", {
  id: serial("id").primaryKey(),
  namespaceId: integer("namespace_id").references(() => namespaces.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  price: real("price").default(0).notNull(), // 0 for free
  durationMinutes: integer("duration_minutes").default(60).notNull(),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sections = pgTable("sections", {
  id: serial("id").primaryKey(),
  mockSetId: integer("mock_set_id").references(() => mockSets.id).notNull(),
  name: text("name").notNull(),
  type: text("type", { enum: ["aptitude", "reasoning", "coding"] }).notNull(),
  order: integer("order").default(0).notNull(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  mockSetId: integer("mock_set_id").references(() => mockSets.id).notNull(),
  sectionId: integer("section_id").references(() => sections.id),
  type: text("type", { enum: ["MCQ", "NAT", "CODING"] }).notNull(),
  questionText: text("question_text").notNull(),
  options: jsonb("options"), // Array of strings for MCQ, null for NAT/CODING
  correctAnswer: text("correct_answer").notNull(), // Store as string even for NAT
  marks: integer("marks").default(1).notNull(),
  negativeMarks: real("negative_marks").default(0), // Marks deducted for wrong answer
  // Coding question specific fields
  codeTemplate: jsonb("code_template"), // { java: "...", python: "...", etc }
  testCases: jsonb("test_cases"), // [{ input: "...", expectedOutput: "..." }]
  allowedLanguages: jsonb("allowed_languages"), // ["java", "python", "c", "cpp", "javascript"]
});

export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  mockSetId: integer("mock_set_id").references(() => mockSets.id).notNull(),
  paymentId: text("payment_id"),
  orderId: text("order_id"),
  amount: real("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const schedules = pgTable("schedules", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  mockSetId: integer("mock_set_id").references(() => mockSets.id).notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  status: text("status", { enum: ["scheduled", "completed", "missed", "cancelled"] }).default("scheduled").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  scheduleId: integer("schedule_id").references(() => schedules.id).notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
  score: real("score").default(0),
  tabSwitchCount: integer("tab_switch_count").default(0),
  isSubmitted: boolean("is_submitted").default(false),
});

export const answers = pgTable("answers", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").references(() => attempts.id).notNull(),
  questionId: integer("question_id").references(() => questions.id).notNull(),
  userAnswer: text("user_answer"),
  isCorrect: boolean("is_correct"),
});

// === RELATIONS ===

export const usersRelations = relations(users, ({ many }) => ({
  purchases: many(purchases),
  schedules: many(schedules),
}));

export const namespacesRelations = relations(namespaces, ({ one, many }) => ({
  creator: one(users, { fields: [namespaces.createdBy], references: [users.id] }),
  mockSets: many(mockSets),
}));

export const mockSetsRelations = relations(mockSets, ({ one, many }) => ({
  namespace: one(namespaces, { fields: [mockSets.namespaceId], references: [namespaces.id] }),
  sections: many(sections),
  questions: many(questions),
}));

export const sectionsRelations = relations(sections, ({ one, many }) => ({
  mockSet: one(mockSets, { fields: [sections.mockSetId], references: [mockSets.id] }),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  mockSet: one(mockSets, { fields: [questions.mockSetId], references: [mockSets.id] }),
  section: one(sections, { fields: [questions.sectionId], references: [sections.id] }),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, { fields: [purchases.userId], references: [users.id] }),
  mockSet: one(mockSets, { fields: [purchases.mockSetId], references: [mockSets.id] }),
}));

export const schedulesRelations = relations(schedules, ({ one, many }) => ({
  user: one(users, { fields: [schedules.userId], references: [users.id] }),
  mockSet: one(mockSets, { fields: [schedules.mockSetId], references: [mockSets.id] }),
  attempts: many(attempts),
}));

export const attemptsRelations = relations(attempts, ({ one, many }) => ({
  schedule: one(schedules, { fields: [attempts.scheduleId], references: [schedules.id] }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  attempt: one(attempts, { fields: [answers.attemptId], references: [attempts.id] }),
  question: one(questions, { fields: [answers.questionId], references: [questions.id] }),
}));


// === BASE SCHEMAS ===

export const insertNamespaceSchema = createInsertSchema(namespaces).omit({ id: true, createdAt: true, createdBy: true });
export const insertMockSetSchema = createInsertSchema(mockSets).omit({ id: true, createdAt: true });
export const insertSectionSchema = createInsertSchema(sections).omit({ id: true });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true });
export const insertPurchaseSchema = createInsertSchema(purchases).omit({ id: true, createdAt: true });
export const insertScheduleSchema = createInsertSchema(schedules).omit({ id: true, createdAt: true, status: true, userId: true });
export const insertAttemptSchema = createInsertSchema(attempts).omit({ id: true, startedAt: true, endedAt: true, score: true, isSubmitted: true });
export const insertAnswerSchema = createInsertSchema(answers).omit({ id: true, isCorrect: true });


// === TYPES ===
// User type is exported from ./models/auth.ts
export type Namespace = typeof namespaces.$inferSelect;
export type MockSet = typeof mockSets.$inferSelect;
export type Section = typeof sections.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type Schedule = typeof schedules.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type Answer = typeof answers.$inferSelect;

export type InsertSection = z.infer<typeof insertSectionSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

// Coding question types
export type TestCase = {
  input: string;
  expectedOutput: string;
};

export type CodeTemplate = {
  [language: string]: string;
};

export type SupportedLanguage = "java" | "python" | "c" | "cpp" | "javascript";
