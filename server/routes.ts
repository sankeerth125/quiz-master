import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import crypto from "crypto";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { isAuthenticated } from "./replit_integrations/auth";
import { seed } from "./seed";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  await setupAuth(app);
  registerAuthRoutes(app);

  // Trigger seed on startup (safe to call multiple times)
  seed().catch(console.error);

  // Helper to get user with role check. Uses Replit Auth user ID (claims.sub)
  const getLocalUser = async (req: any) => {
    if (!req.user?.claims?.sub) return null;
    const userId = req.user.claims.sub;
    
    // Get user from DB (auth system already upserted them)
    let user = await storage.getUser(userId);
    
    if (user) {
      // Check if this is the first user and make them master admin
      const allUsers = await storage.getAllUsers();
      if (allUsers.length === 1 && allUsers[0].id === user.id && user.role === 'user') {
        await storage.updateUserRole(user.id, 'masterAdmin');
        user.role = 'masterAdmin';
      }
    }
    
    return user;
  };

  // Middleware to ensure local user exists and attach to req
  const ensureUser = async (req: any, res: any, next: any) => {
    try {
      const user = await getLocalUser(req);
      if (!user) return res.status(401).json({ message: "Unauthorized" });
      req.localUser = user;
      next();
    } catch (e) {
      next(e);
    }
  };

  const ensureAdmin = (req: any, res: any, next: any) => {
    if (req.localUser?.role !== "admin" && req.localUser?.role !== "masterAdmin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  const ensureMasterAdmin = (req: any, res: any, next: any) => {
    if (req.localUser?.role !== "masterAdmin") {
      return res.status(403).json({ message: "Master admin access required" });
    }
    next();
  };

  // Helper to check if user can edit a resource (master admin or creator)
  const canEdit = (req: any, creatorId: string | null) => {
    if (req.localUser?.role === "masterAdmin") return true;
    if (req.localUser?.role === "admin" && creatorId === req.localUser?.id) return true;
    return false;
  };

  // === Current User with Role ===
  app.get("/api/me", isAuthenticated, ensureUser, (req: any, res) => {
    res.json({
      id: req.localUser.id,
      email: req.localUser.email,
      firstName: req.localUser.firstName,
      lastName: req.localUser.lastName,
      role: req.localUser.role,
      profileImageUrl: req.localUser.profileImageUrl
    });
  });

  // === Namespaces ===
  app.get(api.namespaces.list.path, async (req, res) => {
    const namespaces = await storage.getNamespaces();
    res.json(namespaces);
  });

  app.post(api.namespaces.create.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const input = api.namespaces.create.input.parse(req.body);
      const ns = await storage.createNamespace({ ...input, createdBy: req.localUser.id });
      res.status(201).json(ns);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.namespaces.get.path, async (req, res) => {
    const ns = await storage.getNamespace(Number(req.params.id));
    if (!ns) return res.status(404).json({ message: "Namespace not found" });
    res.json(ns);
  });

  app.patch(api.namespaces.update.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const nsId = Number(req.params.id);
      const ns = await storage.getNamespace(nsId);
      if (!ns) return res.status(404).json({ message: "Namespace not found" });
      
      if (!canEdit(req, ns.createdBy)) {
        return res.status(403).json({ message: "You can only edit namespaces you created" });
      }
      
      const input = api.namespaces.update.input.parse(req.body);
      const updated = await storage.updateNamespace(nsId, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.namespaces.delete.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const nsId = Number(req.params.id);
      const ns = await storage.getNamespace(nsId);
      if (!ns) return res.status(404).json({ message: "Namespace not found" });
      
      if (!canEdit(req, ns.createdBy)) {
        return res.status(403).json({ message: "You can only delete namespaces you created" });
      }
      
      await storage.deleteNamespace(nsId);
      res.json({ success: true });
    } catch (err) {
      throw err;
    }
  });

  // === Mock Sets ===
  app.get(api.mockSets.list.path, async (req, res) => {
    const mocks = await storage.getMockSets(Number(req.params.namespaceId));
    res.json(mocks);
  });

  app.post(api.mockSets.create.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const input = api.mockSets.create.input.parse(req.body);
      const mock = await storage.createMockSet({ 
        ...input, 
        namespaceId: Number(req.params.namespaceId),
        createdBy: req.localUser.id
      });
      res.status(201).json(mock);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  const allowedLanguagesEnum = z.enum(["python", "java", "c", "cpp", "javascript"]);
  
  const jsonImportSchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    price: z.number().min(0).default(0),
    durationMinutes: z.number().min(1).default(60),
    sections: z.array(z.object({
      name: z.string().min(1, "Section name is required"),
      type: z.enum(["aptitude", "reasoning", "coding"]),
      order: z.number().optional(),
      questions: z.array(z.object({
        type: z.enum(["MCQ", "NAT", "CODING"]),
        questionText: z.string().min(1, "Question text is required"),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string().min(1, "Correct answer is required"),
        marks: z.number().min(1).default(1),
        negativeMarks: z.number().min(0).default(0),
        allowedLanguages: z.array(allowedLanguagesEnum).optional(),
        codeTemplate: z.record(z.string()).optional(),
        testCases: z.array(z.object({
          input: z.string(),
          expectedOutput: z.string()
        })).optional()
      })).min(1, "Each section must have at least one question")
    })).min(1, "At least one section is required")
  });

  app.post("/api/namespaces/:namespaceId/mock-sets/import", isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const namespaceId = Number(req.params.namespaceId);
      const ns = await storage.getNamespace(namespaceId);
      if (!ns) return res.status(404).json({ message: "Namespace not found" });
      
      const input = jsonImportSchema.parse(req.body);
      
      for (const section of input.sections) {
        for (const q of section.questions) {
          if (q.type === "MCQ") {
            if (!q.options || q.options.length < 2) {
              return res.status(400).json({ message: "MCQ questions must have at least 2 options" });
            }
            if (!q.options.includes(q.correctAnswer)) {
              return res.status(400).json({ 
                message: `MCQ correctAnswer "${q.correctAnswer}" must match one of the options` 
              });
            }
          }
        }
      }
      
      const mockSet = await storage.createMockSet({
        namespaceId,
        title: input.title,
        description: input.description,
        price: input.price,
        durationMinutes: input.durationMinutes,
        createdBy: req.localUser.id
      });
      
      for (let sIdx = 0; sIdx < input.sections.length; sIdx++) {
        const sectionData = input.sections[sIdx];
        const section = await storage.createSection({
          mockSetId: mockSet.id,
          name: sectionData.name,
          type: sectionData.type,
          order: sectionData.order ?? sIdx
        });
        
        for (const q of sectionData.questions) {
          await storage.createQuestion({
            mockSetId: mockSet.id,
            sectionId: section.id,
            type: q.type,
            questionText: q.questionText,
            options: q.options ?? null,
            correctAnswer: q.correctAnswer,
            marks: q.marks,
            negativeMarks: q.negativeMarks ?? 0,
            allowedLanguages: q.allowedLanguages ?? null,
            codeTemplate: q.codeTemplate ?? null,
            testCases: q.testCases ?? null
          });
        }
      }
      
      res.status(201).json({ 
        success: true, 
        mockSetId: mockSet.id,
        message: `Created "${input.title}" with ${input.sections.length} sections`
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        console.error("JSON import validation error:", err.errors);
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("JSON import error:", err);
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      res.status(500).json({ message: `Failed to import test: ${errorMessage}` });
    }
  });

  app.get(api.mockSets.get.path, async (req, res) => {
    const mock = await storage.getMockSet(Number(req.params.id));
    if (!mock) return res.status(404).json({ message: "Mock Set not found" });
    res.json(mock);
  });

  // Update mock set (admin who created or master admin)
  app.patch(api.mockSets.update.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const mockId = Number(req.params.id);
      const mock = await storage.getMockSet(mockId);
      if (!mock) return res.status(404).json({ message: "Mock Set not found" });
      
      if (!canEdit(req, mock.createdBy)) {
        return res.status(403).json({ message: "You can only edit mock tests you created" });
      }
      
      const input = api.mockSets.update.input.parse(req.body);
      
      // Validate business rules
      if (input.price !== undefined && input.price < 0) {
        return res.status(400).json({ message: "Price cannot be negative" });
      }
      if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
        return res.status(400).json({ message: "Duration must be greater than 0" });
      }
      
      // Only allow whitelisted fields
      const safeUpdate: { title?: string; description?: string; price?: number; durationMinutes?: number } = {};
      if (input.title !== undefined) safeUpdate.title = input.title;
      if (input.description !== undefined) safeUpdate.description = input.description;
      if (input.price !== undefined) safeUpdate.price = input.price;
      if (input.durationMinutes !== undefined) safeUpdate.durationMinutes = input.durationMinutes;
      
      const updated = await storage.updateMockSet(mockId, safeUpdate);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Delete mock set (admin who created or master admin)
  app.delete("/api/mock-sets/:id", isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const mockId = Number(req.params.id);
      const mock = await storage.getMockSet(mockId);
      if (!mock) return res.status(404).json({ message: "Mock Set not found" });
      
      // Check ownership: master admin can delete any, regular admin only their own
      if (!canEdit(req, mock.createdBy)) {
        return res.status(403).json({ message: "You can only delete mock tests you created" });
      }
      
      await storage.deleteMockSet(mockId);
      res.json({ success: true });
    } catch (err) {
      console.error("Delete mock set error:", err);
      res.status(500).json({ message: "Failed to delete mock set" });
    }
  });

  // Get leaderboard for a mock set (admins only)
  app.get("/api/mock-sets/:id/leaderboard", isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const mockId = Number(req.params.id);
      const mock = await storage.getMockSet(mockId);
      if (!mock) return res.status(404).json({ message: "Mock Set not found" });
      
      // Master admin can see any, regular admin only their own mock sets
      if (req.localUser.role !== "masterAdmin" && mock.createdBy !== req.localUser.id) {
        return res.status(403).json({ message: "You can only view leaderboards for your own mock tests" });
      }
      
      const leaderboard = await storage.getLeaderboard(mockId);
      res.json(leaderboard);
    } catch (err) {
      console.error("Leaderboard error:", err);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // === Sections ===
  app.get(api.sections.list.path, async (req, res) => {
    const sectionsList = await storage.getSections(Number(req.params.mockSetId));
    res.json(sectionsList);
  });

  app.post(api.sections.create.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const mockSetId = Number(req.params.mockSetId);
      const mock = await storage.getMockSet(mockSetId);
      if (!mock) return res.status(404).json({ message: "Mock Set not found" });
      
      if (!canEdit(req, mock.createdBy)) {
        return res.status(403).json({ message: "You can only add sections to your own mock tests" });
      }
      
      const input = api.sections.create.input.parse(req.body);
      const section = await storage.createSection({ ...input, mockSetId });
      res.status(201).json(section);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.sections.update.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const sectionId = Number(req.params.id);
      const section = await storage.getSection(sectionId);
      if (!section) return res.status(404).json({ message: "Section not found" });
      
      const mock = await storage.getMockSet(section.mockSetId);
      if (!mock || !canEdit(req, mock.createdBy)) {
        return res.status(403).json({ message: "You can only edit sections in your own mock tests" });
      }
      
      const input = api.sections.update.input.parse(req.body);
      const updated = await storage.updateSection(sectionId, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.sections.delete.path, isAuthenticated, ensureUser, ensureAdmin, async (req: any, res) => {
    try {
      const sectionId = Number(req.params.id);
      const section = await storage.getSection(sectionId);
      if (!section) return res.status(404).json({ message: "Section not found" });
      
      const mock = await storage.getMockSet(section.mockSetId);
      if (!mock || !canEdit(req, mock.createdBy)) {
        return res.status(403).json({ message: "You can only delete sections in your own mock tests" });
      }
      
      await storage.deleteSection(sectionId);
      res.json({ success: true });
    } catch (err) {
      console.error("Delete section error:", err);
      res.status(500).json({ message: "Failed to delete section" });
    }
  });

  // === Questions ===
  app.get(api.questions.list.path, async (req, res) => {
    const questions = await storage.getQuestions(Number(req.params.mockSetId));
    res.json(questions);
  });

  app.post(api.questions.create.path, isAuthenticated, ensureUser, ensureAdmin, async (req, res) => {
    try {
      const input = api.questions.create.input.parse(req.body);
      const q = await storage.createQuestion({ ...input, mockSetId: Number(req.params.mockSetId) });
      res.status(201).json(q);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Code Execution (using Piston API) ===
  const pistonLanguageMap: Record<string, { language: string; version: string }> = {
    java: { language: "java", version: "15.0.2" },
    python: { language: "python", version: "3.10.0" },
    c: { language: "c", version: "10.2.0" },
    cpp: { language: "c++", version: "10.2.0" },
    javascript: { language: "javascript", version: "18.15.0" }
  };

  app.post(api.codeExecution.run.path, isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const input = api.codeExecution.run.input.parse(req.body);
      const { language, code, input: stdin } = input;
      
      const langConfig = pistonLanguageMap[language];
      if (!langConfig) {
        return res.status(400).json({ message: "Unsupported language" });
      }
      
      const startTime = Date.now();
      
      const response = await fetch("https://emkc.org/api/v2/piston/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: langConfig.language,
          version: langConfig.version,
          files: [{ content: code }],
          stdin: stdin || ""
        })
      });
      
      const result = await response.json();
      const executionTime = Date.now() - startTime;
      
      if (result.run) {
        res.json({
          success: !result.run.stderr,
          output: result.run.stdout || "",
          error: result.run.stderr || undefined,
          executionTime
        });
      } else {
        res.json({
          success: false,
          output: "",
          error: result.message || "Execution failed",
          executionTime
        });
      }
    } catch (err) {
      console.error("Code execution error:", err);
      res.status(500).json({ message: "Code execution failed" });
    }
  });

  app.post(api.codeExecution.runTestCases.path, isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const input = api.codeExecution.runTestCases.input.parse(req.body);
      const { language, code, testCases } = input;
      
      const langConfig = pistonLanguageMap[language];
      if (!langConfig) {
        return res.status(400).json({ message: "Unsupported language" });
      }
      
      const results = [];
      let passed = 0;
      
      for (const testCase of testCases) {
        try {
          const response = await fetch("https://emkc.org/api/v2/piston/execute", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              language: langConfig.language,
              version: langConfig.version,
              files: [{ content: code }],
              stdin: testCase.input
            })
          });
          
          const result = await response.json();
          const actualOutput = (result.run?.stdout || "").trim();
          const expectedOutput = testCase.expectedOutput.trim();
          const isPassed = actualOutput === expectedOutput;
          
          if (isPassed) passed++;
          
          results.push({
            input: testCase.input,
            expectedOutput: testCase.expectedOutput,
            actualOutput,
            passed: isPassed,
            error: result.run?.stderr || undefined
          });
        } catch (err) {
          results.push({
            input: testCase.input,
            expectedOutput: testCase.expectedOutput,
            actualOutput: "",
            passed: false,
            error: "Execution failed"
          });
        }
      }
      
      res.json({ passed, total: testCases.length, results });
    } catch (err) {
      console.error("Test cases execution error:", err);
      res.status(500).json({ message: "Test execution failed" });
    }
  });

  // === Payments (Cashfree) ===
  const cashfreeConfigured = process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY;
  const cashfreeBaseUrl = process.env.NODE_ENV === 'production' 
    ? 'https://api.cashfree.com/pg' 
    : 'https://sandbox.cashfree.com/pg';

  app.post(api.payments.createOrder.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const { mockSetId } = req.body;
    const mock = await storage.getMockSet(mockSetId);
    if (!mock) return res.status(404).json({ message: "Mock not found" });

    // Check if already purchased
    const existing = await storage.getPurchase(req.localUser.id, mockSetId);
    if (existing) return res.status(400).json({ message: "Already purchased" });

    const amount = mock.price;
    const currency = "INR";

    // Allow admin/masterAdmin to bypass payment (free purchase)
    if (amount === 0 || req.localUser.role === 'admin' || req.localUser.role === 'masterAdmin') {
      return res.json({
        orderId: "free_" + Date.now(),
        amount: 0,
        currency,
        paymentSessionId: null
      });
    }

    try {
      if (cashfreeConfigured) {
        const orderId = `order_${Date.now()}_${mockSetId}`;
        const returnUrl = `${req.protocol}://${req.get('host')}/payment-callback?order_id={order_id}&mockSetId=${mockSetId}`;
        
        const response = await fetch(`${cashfreeBaseUrl}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-id': process.env.CASHFREE_APP_ID!,
            'x-client-secret': process.env.CASHFREE_SECRET_KEY!,
            'x-api-version': '2023-08-01'
          },
          body: JSON.stringify({
            order_amount: amount,
            order_currency: currency,
            order_id: orderId,
            customer_details: {
              customer_id: req.localUser.id,
              customer_email: req.localUser.email || "customer@example.com",
              customer_phone: "9999999999"
            },
            order_meta: {
              return_url: returnUrl
            }
          })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error("Cashfree create order error:", errorData);
          throw new Error("Failed to create order");
        }
        
        const orderData = await response.json();
        
        res.json({
          orderId: orderData.order_id,
          amount: orderData.order_amount,
          currency: orderData.order_currency,
          paymentSessionId: orderData.payment_session_id
        });
      } else {
        // Simulation mode
        res.json({
          orderId: "order_sim_" + Date.now(),
          amount,
          currency,
          paymentSessionId: "sim_session_" + Date.now()
        });
      }
    } catch (error) {
      console.error("Cashfree Error:", error);
      res.status(500).json({ message: "Payment initialization failed" });
    }
  });

  app.post(api.payments.verify.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const { orderId, mockSetId } = req.body;
    
    // In simulation mode or free mock
    if (orderId.startsWith("free_") || orderId.startsWith("order_sim_")) {
       const purchase = await storage.createPurchase({
        userId: req.localUser.id,
        mockSetId,
        paymentId: "free",
        orderId,
        amount: 0
      });
      return res.json({ success: true, purchaseId: purchase.id });
    }

    // Verify payment with Cashfree
    if (cashfreeConfigured) {
      try {
        const response = await fetch(`${cashfreeBaseUrl}/orders/${orderId}/payments`, {
          method: 'GET',
          headers: {
            'x-client-id': process.env.CASHFREE_APP_ID!,
            'x-client-secret': process.env.CASHFREE_SECRET_KEY!,
            'x-api-version': '2023-08-01'
          }
        });
        
        if (!response.ok) {
          throw new Error("Failed to verify payment");
        }
        
        const payments = await response.json();
        
        // Find successful payment
        const successfulPayment = Array.isArray(payments) 
          ? payments.find((p: any) => p.payment_status === "SUCCESS")
          : null;
        
        if (successfulPayment) {
          const mock = await storage.getMockSet(mockSetId);
          const purchase = await storage.createPurchase({
            userId: req.localUser.id,
            mockSetId,
            paymentId: successfulPayment.cf_payment_id?.toString(),
            orderId,
            amount: mock!.price
          });
          res.json({ success: true, purchaseId: purchase.id });
        } else {
          res.status(400).json({ message: "Payment not successful" });
        }
      } catch (error) {
        console.error("Cashfree verification error:", error);
        res.status(500).json({ message: "Payment verification failed" });
      }
    } else {
       res.status(500).json({ message: "Cashfree not configured" });
    }
  });

  // === Purchases ===
  app.get(api.purchases.list.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const userPurchases = await storage.getUserPurchases(req.localUser.id);
    res.json(userPurchases);
  });

  // === Scheduling ===
  app.post(api.schedules.create.path, isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const { mockSetId, scheduledAt } = req.body;
      
      if (!mockSetId || !scheduledAt) {
        return res.status(400).json({ message: "mockSetId and scheduledAt are required" });
      }
      
      // Verify purchase (admins bypass)
      if (req.localUser.role !== 'admin') {
        const purchase = await storage.getPurchase(req.localUser.id, mockSetId);
        if (!purchase) {
          const mock = await storage.getMockSet(mockSetId);
          if (mock && mock.price > 0) {
            return res.status(402).json({ message: "Purchase required" });
          }
        }
      }

      const schedule = await storage.createSchedule({ 
        mockSetId,
        scheduledAt: new Date(scheduledAt),
        userId: req.localUser.id 
      });
      res.status(201).json(schedule);
    } catch (err) {
      console.error('Schedule creation error:', err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create schedule" });
    }
  });

  app.get(api.schedules.list.path, isAuthenticated, ensureUser, async (req: any, res) => {
    // Auto-expire stale schedules before listing
    await storage.expireStaleSchedules();
    const schedules = await storage.getSchedules(req.localUser.id);
    res.json(schedules);
  });

  // Cancel a scheduled exam (user can only cancel their own)
  app.post("/api/schedules/:id/cancel", isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const scheduleId = Number(req.params.id);
      const schedule = await storage.getSchedule(scheduleId);
      
      if (!schedule) {
        return res.status(404).json({ message: "Schedule not found" });
      }
      
      if (schedule.userId !== req.localUser.id) {
        return res.status(403).json({ message: "You can only cancel your own schedules" });
      }
      
      if (schedule.status !== "scheduled") {
        return res.status(400).json({ message: "Can only cancel scheduled exams" });
      }
      
      await storage.cancelSchedule(scheduleId);
      res.json({ success: true });
    } catch (err) {
      console.error("Cancel schedule error:", err);
      res.status(500).json({ message: "Failed to cancel schedule" });
    }
  });

  // === Results ===
  app.get(api.results.list.path, isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const results = await storage.getResults(req.localUser.id);
      res.json(results);
    } catch (err) {
      console.error('Results fetch error:', err);
      res.status(500).json({ message: "Failed to fetch results" });
    }
  });

  // === Exam Engine ===
  app.post(api.exam.start.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const { scheduleId } = req.body;
    const schedule = await storage.getSchedule(scheduleId);
    
    if (!schedule || schedule.userId !== req.localUser.id) {
      return res.status(403).json({ message: "Invalid schedule" });
    }

    // Check time (allow starting if now >= scheduledAt)
    const now = new Date();
    if (now < new Date(schedule.scheduledAt)) {
      return res.status(403).json({ message: "Exam hasn't started yet" });
    }

    const mockSet = await storage.getMockSet(schedule.mockSetId);
    const attempt = await storage.createAttempt(scheduleId);
    
    // Get questions WITHOUT answers
    const allQuestions = await storage.getQuestions(schedule.mockSetId);
    const questionsForUser = allQuestions.map(({ correctAnswer, ...q }) => q);
    
    // Get sections for this mock set
    const mockSetSections = await storage.getSections(schedule.mockSetId);

    res.json({
      attemptId: attempt.id,
      questions: questionsForUser,
      sections: mockSetSections,
      startedAt: attempt.startedAt?.toISOString(),
      durationMinutes: mockSet?.durationMinutes || 45
    });
  });

  app.post(api.exam.submitAnswer.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const { attemptId } = req.params;
    const { questionId, answer } = req.body;
    
    const attempt = await storage.getAttempt(Number(attemptId));
    if (!attempt) return res.status(404).json({ message: "Attempt not found" });
    
    const schedule = await storage.getSchedule(attempt.scheduleId);
    if (!schedule || schedule.userId !== req.localUser.id) return res.status(403).json({ message: "Unauthorized" });

    const mockQuestions = await storage.getQuestions(schedule.mockSetId);
    const question = mockQuestions.find(q => q.id === questionId);
    
    let isCorrect = false;
    if (question) {
        isCorrect = question.correctAnswer === answer;
    }

    await storage.saveAnswer(Number(attemptId), questionId, answer, isCorrect);
    res.json({ success: true });
  });

  app.post(api.exam.updateProctoring.path, isAuthenticated, ensureUser, async (req: any, res) => {
    const { attemptId } = req.params;
    const { action } = req.body;

    if (action === "tab_switch") {
        const attempt = await storage.getAttempt(Number(attemptId));
        if (attempt) {
            const newCount = (attempt.tabSwitchCount || 0) + 1;
            await storage.updateAttempt(Number(attemptId), { tabSwitchCount: newCount });
            
            if (newCount > 3) {
                 return res.json({ warningCount: newCount, autoSubmitted: true });
            }
            return res.json({ warningCount: newCount, autoSubmitted: false });
        }
    }
    res.json({ warningCount: 0, autoSubmitted: false });
  });

  app.post(api.exam.submit.path, isAuthenticated, ensureUser, async (req: any, res) => {
     try {
       const { attemptId } = req.params;
       
       const attempt = await storage.getAttempt(Number(attemptId));
       if (!attempt) return res.status(404).json({ message: "Attempt not found" });
       
       // Check if already submitted
       if (attempt.isSubmitted) {
         return res.status(400).json({ message: "Exam already submitted" });
       }
       
       const schedule = await storage.getSchedule(attempt.scheduleId);
       if (!schedule) return res.status(404).json({ message: "Schedule not found" });
       
       const userAnswers = await storage.getAnswersForAttempt(Number(attemptId));
       const questionsList = await storage.getQuestions(schedule.mockSetId);
       
       let score = 0;
       let correctCount = 0;
       let wrongCount = 0;
       
       userAnswers.forEach(ans => {
           const q = questionsList.find(q => q.id === ans.questionId);
           if (ans.isCorrect) {
               score += q?.marks || 1;
               correctCount++;
           } else if (ans.userAnswer !== null && ans.userAnswer !== undefined && ans.userAnswer !== "") {
               // Apply negative marking only if user attempted the question with a non-empty answer
               score -= q?.negativeMarks || 0;
               wrongCount++;
           }
       });

       // Submit attempt and update schedule status
       await storage.submitAttempt(Number(attemptId), score);
       await storage.updateScheduleStatus(schedule.id, "completed");
       
       res.json({ 
           score, 
           totalQuestions: questionsList.length, 
           correctAnswers: correctCount 
       });
     } catch (err) {
       console.error('Exam submit error:', err);
       res.status(500).json({ message: "Failed to submit exam" });
     }
  });

  // === Exam Review ===
  app.get("/api/exam/:attemptId/review", isAuthenticated, ensureUser, async (req: any, res) => {
    try {
      const attemptId = Number(req.params.attemptId);
      const attempt = await storage.getAttempt(attemptId);
      if (!attempt || !attempt.isSubmitted) {
        return res.status(404).json({ message: "Completed attempt not found" });
      }

      const schedule = await storage.getSchedule(attempt.scheduleId);
      if (!schedule || schedule.userId !== req.localUser.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const mockSet = await storage.getMockSet(schedule.mockSetId);
      const questions = await storage.getQuestions(schedule.mockSetId);
      const userAnswers = await storage.getAnswersForAttempt(attemptId);

      const review = questions.map(q => {
        const userAns = userAnswers.find(a => a.questionId === q.id);
        return {
          id: q.id,
          questionText: q.questionText,
          type: q.type,
          options: q.options,
          marks: q.marks,
          negativeMarks: q.negativeMarks || 0,
          correctAnswer: q.correctAnswer,
          userAnswer: userAns?.userAnswer || null,
          isCorrect: userAns?.isCorrect || false
        };
      });

      res.json({
        attemptId,
        mockSetTitle: mockSet?.title || "Unknown",
        score: attempt.score || 0,
        totalQuestions: questions.length,
        questions: review
      });
    } catch (err) {
      console.error('Review fetch error:', err);
      res.status(500).json({ message: "Failed to fetch review" });
    }
  });

  // === User Management (Master Admin only) ===
  app.get("/api/users", isAuthenticated, ensureUser, ensureMasterAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(u => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        createdAt: u.createdAt
      })));
    } catch (err) {
      console.error('Users fetch error:', err);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/users/:userId/role", isAuthenticated, ensureUser, ensureMasterAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!['admin', 'user'].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Can only set admin or user." });
      }

      // Cannot change your own role
      if (userId === req.localUser.id) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }

      await storage.updateUserRole(userId, role);
      res.json({ success: true });
    } catch (err) {
      console.error('Role update error:', err);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  return httpServer;
}
