import { 
  users,
  namespaces, 
  mockSets, 
  sections,
  questions, 
  purchases, 
  schedules, 
  attempts, 
  answers,
  type User,
  type Namespace,
  type MockSet,
  type Section,
  type Question,
  type Purchase,
  type Schedule,
  type Attempt,
  type Answer,
  type InsertSection,
  type InsertQuestion
} from "@shared/schema";
import { db } from "./db";
import { eq, and, lt, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Namespaces
  getNamespaces(): Promise<Namespace[]>;
  getNamespace(id: number): Promise<Namespace | undefined>;
  createNamespace(data: any): Promise<Namespace>;
  updateNamespace(id: number, data: Partial<{name: string; description: string}>): Promise<Namespace | undefined>;
  deleteNamespace(id: number): Promise<void>;

  // Mock Sets
  getMockSets(namespaceId: number): Promise<MockSet[]>;
  getAllMockSets(): Promise<MockSet[]>;
  getMockSet(id: number): Promise<MockSet | undefined>;
  createMockSet(data: any): Promise<MockSet>;
  updateMockSet(id: number, data: Partial<{title: string; description: string; price: number; durationMinutes: number}>): Promise<MockSet | undefined>;
  deleteMockSet(id: number): Promise<void>;

  // Sections
  getSections(mockSetId: number): Promise<Section[]>;
  getSection(id: number): Promise<Section | undefined>;
  createSection(data: InsertSection): Promise<Section>;
  updateSection(id: number, data: Partial<{name: string; type: "aptitude" | "reasoning" | "coding"; order: number}>): Promise<Section | undefined>;
  deleteSection(id: number): Promise<void>;

  // Questions
  getQuestions(mockSetId: number): Promise<Question[]>;
  createQuestion(data: InsertQuestion): Promise<Question>;
  bulkUpdateQuestionMarks(mockSetId: number, updates: { marks?: number; negativeMarks?: number }): Promise<number>;

  // Purchases
  createPurchase(data: any): Promise<Purchase>;
  getPurchase(userId: string, mockSetId: number): Promise<Purchase | undefined>;
  getUserPurchases(userId: string): Promise<Array<{ mockSetId: number }>>;

  // Schedules
  createSchedule(data: any): Promise<Schedule>;
  getSchedules(userId: string): Promise<(Schedule & { mockSet: MockSet })[]>;
  getSchedule(id: number): Promise<Schedule | undefined>;
  updateScheduleStatus(id: number, status: "scheduled" | "completed" | "missed" | "cancelled"): Promise<void>;
  cancelSchedule(id: number): Promise<void>;
  expireStaleSchedules(): Promise<void>;

  // Attempts
  createAttempt(scheduleId: number): Promise<Attempt>;
  getAttempt(id: number): Promise<Attempt | undefined>;
  updateAttempt(id: number, data: Partial<Attempt>): Promise<Attempt>;
  submitAttempt(id: number, score: number): Promise<Attempt>;
  
  // Answers
  saveAnswer(attemptId: number, questionId: number, answer: string, isCorrect: boolean): Promise<void>;
  getAnswersForAttempt(attemptId: number): Promise<Answer[]>;
  
  // User Helpers
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: string): Promise<void>;

  // Results
  getResults(userId: string): Promise<Array<{
    scheduleId: number;
    attemptId: number | null;
    mockSetTitle: string;
    mockSetId: number;
    completedAt: string;
    score: number;
    totalQuestions: number;
    durationMinutes: number;
  }>>;

  // Leaderboard
  getLeaderboard(mockSetId: number): Promise<Array<{
    rank: number;
    userId: string;
    userName: string;
    userEmail: string;
    score: number;
    totalQuestions: number;
    completedAt: string;
    durationSeconds: number;
  }>>;
}

export class DatabaseStorage implements IStorage {
  // Namespaces
  async getNamespaces(): Promise<Namespace[]> {
    return await db.select().from(namespaces);
  }

  async getNamespace(id: number): Promise<Namespace | undefined> {
    const [ns] = await db.select().from(namespaces).where(eq(namespaces.id, id));
    return ns;
  }

  async createNamespace(data: any): Promise<Namespace> {
    const [ns] = await db.insert(namespaces).values(data).returning();
    return ns;
  }

  async updateNamespace(id: number, data: Partial<{name: string; description: string}>): Promise<Namespace | undefined> {
    const [ns] = await db.update(namespaces).set(data).where(eq(namespaces.id, id)).returning();
    return ns;
  }

  async deleteNamespace(id: number): Promise<void> {
    // Get all mock sets in this namespace and delete them
    const namespaceMockSets = await db.select({ id: mockSets.id }).from(mockSets).where(eq(mockSets.namespaceId, id));
    for (const mock of namespaceMockSets) {
      await this.deleteMockSet(mock.id);
    }
    await db.delete(namespaces).where(eq(namespaces.id, id));
  }

  // Mock Sets
  async getMockSets(namespaceId: number): Promise<MockSet[]> {
    return await db.select().from(mockSets).where(eq(mockSets.namespaceId, namespaceId));
  }

  async getAllMockSets(): Promise<MockSet[]> {
    return await db.select().from(mockSets);
  }

  async getMockSet(id: number): Promise<MockSet | undefined> {
    const [mock] = await db.select().from(mockSets).where(eq(mockSets.id, id));
    return mock;
  }

  async createMockSet(data: any): Promise<MockSet> {
    const [mock] = await db.insert(mockSets).values(data).returning();
    return mock;
  }

  async updateMockSet(id: number, data: Partial<{title: string; description: string; price: number; durationMinutes: number}>): Promise<MockSet | undefined> {
    const [mock] = await db.update(mockSets).set(data).where(eq(mockSets.id, id)).returning();
    return mock;
  }

  async deleteMockSet(id: number): Promise<void> {
    // Delete in order: answers -> attempts -> schedules -> questions -> sections -> purchases -> mockSet
    const mockQuestions = await db.select({ id: questions.id }).from(questions).where(eq(questions.mockSetId, id));
    const questionIds = mockQuestions.map(q => q.id);
    
    const mockSchedules = await db.select({ id: schedules.id }).from(schedules).where(eq(schedules.mockSetId, id));
    for (const schedule of mockSchedules) {
      const scheduleAttempts = await db.select({ id: attempts.id }).from(attempts).where(eq(attempts.scheduleId, schedule.id));
      for (const attempt of scheduleAttempts) {
        await db.delete(answers).where(eq(answers.attemptId, attempt.id));
      }
      await db.delete(attempts).where(eq(attempts.scheduleId, schedule.id));
    }
    await db.delete(schedules).where(eq(schedules.mockSetId, id));
    await db.delete(questions).where(eq(questions.mockSetId, id));
    await db.delete(sections).where(eq(sections.mockSetId, id));
    await db.delete(purchases).where(eq(purchases.mockSetId, id));
    await db.delete(mockSets).where(eq(mockSets.id, id));
  }

  // Sections
  async getSections(mockSetId: number): Promise<Section[]> {
    return await db.select().from(sections).where(eq(sections.mockSetId, mockSetId));
  }

  async getSection(id: number): Promise<Section | undefined> {
    const [section] = await db.select().from(sections).where(eq(sections.id, id));
    return section;
  }

  async createSection(data: InsertSection): Promise<Section> {
    const [section] = await db.insert(sections).values(data).returning();
    return section;
  }

  async updateSection(id: number, data: Partial<{name: string; type: "aptitude" | "reasoning" | "coding"; order: number}>): Promise<Section | undefined> {
    const [section] = await db.update(sections).set(data).where(eq(sections.id, id)).returning();
    return section;
  }

  async deleteSection(id: number): Promise<void> {
    // First remove sectionId from questions in this section
    await db.update(questions).set({ sectionId: null }).where(eq(questions.sectionId, id));
    await db.delete(sections).where(eq(sections.id, id));
  }

  // Questions
  async getQuestions(mockSetId: number): Promise<Question[]> {
    return await db.select().from(questions).where(eq(questions.mockSetId, mockSetId));
  }

  async createQuestion(data: InsertQuestion): Promise<Question> {
    const [q] = await db.insert(questions).values(data).returning();
    return q;
  }

  async bulkUpdateQuestionMarks(mockSetId: number, updates: { marks?: number; negativeMarks?: number }): Promise<number> {
    const updateData: any = {};
    if (updates.marks !== undefined) updateData.marks = updates.marks;
    if (updates.negativeMarks !== undefined) updateData.negativeMarks = updates.negativeMarks;
    
    if (Object.keys(updateData).length === 0) return 0;
    
    const result = await db.update(questions)
      .set(updateData)
      .where(eq(questions.mockSetId, mockSetId))
      .returning();
    return result.length;
  }

  // Purchases
  async createPurchase(data: any): Promise<Purchase> {
    const [purchase] = await db.insert(purchases).values(data).returning();
    return purchase;
  }

  async getPurchase(userId: string, mockSetId: number): Promise<Purchase | undefined> {
    const [purchase] = await db.select().from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.mockSetId, mockSetId)));
    return purchase;
  }

  async getUserPurchases(userId: string): Promise<Array<{ mockSetId: number }>> {
    const userPurchases = await db.select({ mockSetId: purchases.mockSetId })
      .from(purchases)
      .where(eq(purchases.userId, userId));
    return userPurchases;
  }

  // Schedules
  async createSchedule(data: any): Promise<Schedule> {
    const [schedule] = await db.insert(schedules).values(data).returning();
    return schedule;
  }

  async getSchedules(userId: string): Promise<(Schedule & { mockSet: MockSet })[]> {
    const results = await db.select().from(schedules)
      .where(eq(schedules.userId, userId))
      .leftJoin(mockSets, eq(schedules.mockSetId, mockSets.id));
    
    return results.map(r => ({ ...r.schedules, mockSet: r.mock_sets! }));
  }

  async getSchedule(id: number): Promise<Schedule | undefined> {
    const [schedule] = await db.select().from(schedules).where(eq(schedules.id, id));
    return schedule;
  }

  async updateScheduleStatus(id: number, status: "scheduled" | "completed" | "missed" | "cancelled"): Promise<void> {
    await db.update(schedules).set({ status }).where(eq(schedules.id, id));
  }

  async cancelSchedule(id: number): Promise<void> {
    await db.update(schedules).set({ status: "cancelled" }).where(eq(schedules.id, id));
  }

  async expireStaleSchedules(): Promise<void> {
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    // Find schedules that are past their start time + 30 minutes and haven't been started
    const staleSchedules = await db.select({ id: schedules.id })
      .from(schedules)
      .leftJoin(attempts, eq(attempts.scheduleId, schedules.id))
      .where(
        and(
          eq(schedules.status, "scheduled"),
          lt(schedules.scheduledAt, thirtyMinutesAgo)
        )
      );

    // Filter out those that have attempts
    for (const schedule of staleSchedules) {
      const [existingAttempt] = await db.select().from(attempts).where(eq(attempts.scheduleId, schedule.id));
      if (!existingAttempt) {
        await db.update(schedules).set({ status: "missed" }).where(eq(schedules.id, schedule.id));
      }
    }
  }

  // Attempts
  async createAttempt(scheduleId: number): Promise<Attempt> {
    const [attempt] = await db.insert(attempts).values({
      scheduleId,
      startedAt: new Date(),
    }).returning();
    return attempt;
  }

  async getAttempt(id: number): Promise<Attempt | undefined> {
    const [attempt] = await db.select().from(attempts).where(eq(attempts.id, id));
    return attempt;
  }

  async updateAttempt(id: number, data: Partial<Attempt>): Promise<Attempt> {
    const [attempt] = await db.update(attempts)
      .set(data)
      .where(eq(attempts.id, id))
      .returning();
    return attempt;
  }

  async submitAttempt(id: number, score: number): Promise<Attempt> {
    const [attempt] = await db.update(attempts)
      .set({ 
        score, 
        isSubmitted: true, 
        endedAt: new Date() 
      })
      .where(eq(attempts.id, id))
      .returning();
    return attempt;
  }

  // Answers
  async saveAnswer(attemptId: number, questionId: number, userAnswer: string, isCorrect: boolean): Promise<void> {
    const [existing] = await db.select().from(answers)
      .where(and(eq(answers.attemptId, attemptId), eq(answers.questionId, questionId)));

    if (existing) {
      await db.update(answers)
        .set({ userAnswer, isCorrect })
        .where(eq(answers.id, existing.id));
    } else {
      await db.insert(answers).values({
        attemptId,
        questionId,
        userAnswer,
        isCorrect
      });
    }
  }

  async getAnswersForAttempt(attemptId: number): Promise<Answer[]> {
    return await db.select().from(answers).where(eq(answers.attemptId, attemptId));
  }

  // User Helpers
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUserRole(userId: string, role: string): Promise<void> {
    await db.update(users).set({ role: role as "masterAdmin" | "admin" | "user" }).where(eq(users.id, userId));
  }

  // Results
  async getResults(userId: string): Promise<Array<{
    scheduleId: number;
    attemptId: number | null;
    mockSetTitle: string;
    mockSetId: number;
    completedAt: string;
    score: number;
    totalQuestions: number;
    durationMinutes: number;
  }>> {
    const completedSchedules = await db.select().from(schedules)
      .where(and(eq(schedules.userId, userId), eq(schedules.status, "completed")))
      .leftJoin(mockSets, eq(schedules.mockSetId, mockSets.id))
      .leftJoin(attempts, eq(attempts.scheduleId, schedules.id));

    const results = await Promise.all(completedSchedules.map(async (row) => {
      const mockSet = row.mock_sets!;
      const attempt = row.attempts;
      const questionCount = await db.select().from(questions).where(eq(questions.mockSetId, mockSet.id));
      
      return {
        scheduleId: row.schedules.id,
        attemptId: attempt?.id || null,
        mockSetTitle: mockSet.title,
        mockSetId: mockSet.id,
        completedAt: attempt?.endedAt?.toISOString() || row.schedules.scheduledAt.toISOString(),
        score: attempt?.score || 0,
        totalQuestions: questionCount.length,
        durationMinutes: mockSet.durationMinutes,
      };
    }));

    return results;
  }

  // Leaderboard
  async getLeaderboard(mockSetId: number): Promise<Array<{
    rank: number;
    userId: string;
    userName: string;
    userEmail: string;
    score: number;
    totalQuestions: number;
    completedAt: string;
    durationSeconds: number;
  }>> {
    // Get all completed attempts for this mock set
    const mockSchedules = await db.select()
      .from(schedules)
      .where(and(eq(schedules.mockSetId, mockSetId), eq(schedules.status, "completed")))
      .leftJoin(attempts, eq(attempts.scheduleId, schedules.id))
      .leftJoin(users, eq(schedules.userId, users.id));

    const questionCount = await db.select().from(questions).where(eq(questions.mockSetId, mockSetId));
    const totalQuestions = questionCount.length;

    const results = mockSchedules
      .filter(row => row.attempts?.isSubmitted)
      .map(row => ({
        userId: row.schedules.userId,
        userName: row.users?.firstName && row.users?.lastName 
          ? `${row.users.firstName} ${row.users.lastName}` 
          : row.users?.firstName || row.users?.email || "Unknown",
        userEmail: row.users?.email || "",
        score: row.attempts?.score || 0,
        totalQuestions,
        completedAt: row.attempts?.endedAt?.toISOString() || "",
        durationSeconds: row.attempts?.startedAt && row.attempts?.endedAt 
          ? Math.floor((row.attempts.endedAt.getTime() - row.attempts.startedAt.getTime()) / 1000)
          : 0
      }))
      .sort((a, b) => b.score - a.score || a.durationSeconds - b.durationSeconds);

    return results.map((r, index) => ({ ...r, rank: index + 1 }));
  }
}

export const storage = new DatabaseStorage();
