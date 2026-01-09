import { storage } from "./storage";
import { db } from "./db";
import { namespaces, mockSets, questions } from "@shared/schema";

export async function seed() {
  console.log("Checking for seed data...");

  // Check if we already have namespaces
  const existingNamespaces = await storage.getNamespaces();
  if (existingNamespaces.length > 0) {
    console.log("Seed data already exists, skipping.");
    return;
  }

  console.log("Seeding sample data...");

  // Create Sample Namespace (createdBy will be null for seed data)
  const [ns] = await db.insert(namespaces).values({
    name: "Standard Exams",
    description: "Sample certification tests",
    createdBy: null
  }).returning();

  // Create 2 Mock Tests
  const [mock1] = await db.insert(mockSets).values({
    namespaceId: ns.id,
    title: "Web Development Basics",
    description: "Introductory quiz for junior developers",
    price: 499,
    durationMinutes: 30
  }).returning();

  const [mock2] = await db.insert(mockSets).values({
    namespaceId: ns.id,
    title: "Advanced React Patterns",
    description: "Deep dive into performance and architecture",
    price: 999,
    durationMinutes: 60
  }).returning();

  // Add Questions to Mock 1
  await db.insert(questions).values([
    {
      mockSetId: mock1.id,
      type: "MCQ",
      questionText: "What does HTML stand for?",
      options: ["Hyper Text Markup Language", "High Tech Modern Language", "Hyperlink Toolset"],
      correctAnswer: "Hyper Text Markup Language",
      marks: 1
    },
    {
      mockSetId: mock1.id,
      type: "NAT",
      questionText: "How many columns are in a standard CSS grid with 'grid-template-columns: repeat(12, 1fr)'?",
      correctAnswer: "12",
      marks: 1
    }
  ]);

  // Add Questions to Mock 2
  await db.insert(questions).values([
    {
      mockSetId: mock2.id,
      type: "MCQ",
      questionText: "Which hook is used for side effects in React?",
      options: ["useState", "useEffect", "useMemo"],
      correctAnswer: "useEffect",
      marks: 2
    },
    {
      mockSetId: mock2.id,
      type: "MCQ",
      questionText: "What is the primary purpose of useLayoutEffect?",
      options: ["Animations", "Reading layout from the DOM", "Data fetching"],
      correctAnswer: "Reading layout from the DOM",
      marks: 2
    }
  ]);

  console.log("Seeding complete!");
}
