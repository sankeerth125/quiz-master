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

  // Create Free Math Test
  const [mock3] = await db.insert(mockSets).values({
    namespaceId: ns.id,
    title: "Basic Mathematics",
    description: "Free practice test covering arithmetic, algebra, and geometry basics",
    price: 0,
    durationMinutes: 45
  }).returning();

  await db.insert(questions).values([
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is 15 + 27?", options: ["42", "43", "41", "40"], correctAnswer: "42", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is 8 × 7?", options: ["54", "56", "58", "64"], correctAnswer: "56", marks: 1 },
    { mockSetId: mock3.id, type: "NAT", questionText: "What is the square root of 144?", correctAnswer: "12", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "Solve: 2x + 5 = 15. What is x?", options: ["4", "5", "6", "7"], correctAnswer: "5", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is 25% of 80?", options: ["15", "18", "20", "25"], correctAnswer: "20", marks: 1 },
    { mockSetId: mock3.id, type: "NAT", questionText: "What is 17 × 6?", correctAnswer: "102", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is the area of a rectangle with length 8 and width 5?", options: ["35", "40", "45", "50"], correctAnswer: "40", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is 150 ÷ 6?", options: ["20", "24", "25", "30"], correctAnswer: "25", marks: 1 },
    { mockSetId: mock3.id, type: "NAT", questionText: "If a triangle has angles of 60° and 80°, what is the third angle in degrees?", correctAnswer: "40", marks: 1 },
    { mockSetId: mock3.id, type: "MCQ", questionText: "What is 3² + 4²?", options: ["12", "25", "49", "7"], correctAnswer: "25", marks: 1 }
  ]);

  // Create Free Science Test
  const [mock4] = await db.insert(mockSets).values({
    namespaceId: ns.id,
    title: "Science Fundamentals",
    description: "Free practice test covering physics, chemistry, and biology basics",
    price: 0,
    durationMinutes: 30
  }).returning();

  await db.insert(questions).values([
    { mockSetId: mock4.id, type: "MCQ", questionText: "What is the chemical symbol for water?", options: ["H2O", "CO2", "NaCl", "O2"], correctAnswer: "H2O", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correctAnswer: "Mars", marks: 1 },
    { mockSetId: mock4.id, type: "NAT", questionText: "How many bones are in the adult human body?", correctAnswer: "206", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "What is the speed of light in vacuum (km/s)?", options: ["300,000", "150,000", "450,000", "600,000"], correctAnswer: "300,000", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "Which gas do plants absorb from the atmosphere?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], correctAnswer: "Carbon Dioxide", marks: 1 },
    { mockSetId: mock4.id, type: "NAT", questionText: "What is the atomic number of Carbon?", correctAnswer: "6", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "What is the largest organ in the human body?", options: ["Heart", "Liver", "Brain", "Skin"], correctAnswer: "Skin", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "Which force keeps planets in orbit around the Sun?", options: ["Magnetic", "Gravitational", "Nuclear", "Electrical"], correctAnswer: "Gravitational", marks: 1 },
    { mockSetId: mock4.id, type: "NAT", questionText: "What is the boiling point of water in Celsius?", correctAnswer: "100", marks: 1 },
    { mockSetId: mock4.id, type: "MCQ", questionText: "What type of animal is a dolphin?", options: ["Fish", "Reptile", "Mammal", "Amphibian"], correctAnswer: "Mammal", marks: 1 }
  ]);

  console.log("Seeding complete!");
}
