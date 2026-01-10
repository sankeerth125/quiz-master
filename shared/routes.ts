import { z } from 'zod';
import { 
  insertNamespaceSchema, 
  insertMockSetSchema, 
  insertSectionSchema,
  insertQuestionSchema, 
  insertScheduleSchema,
  insertAnswerSchema,
  namespaces,
  mockSets,
  sections,
  questions,
  schedules,
  attempts,
  purchases,
  answers
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  })
};

export const api = {
  // === Namespaces ===
  namespaces: {
    list: {
      method: 'GET' as const,
      path: '/api/namespaces',
      responses: {
        200: z.array(z.custom<typeof namespaces.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/namespaces',
      input: insertNamespaceSchema,
      responses: {
        201: z.custom<typeof namespaces.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/namespaces/:id',
      responses: {
        200: z.custom<typeof namespaces.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/namespaces/:id',
      input: z.object({
        name: z.string().optional(),
        description: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof namespaces.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/namespaces/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        403: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    }
  },

  // === Mock Sets ===
  mockSets: {
    list: {
      method: 'GET' as const,
      path: '/api/namespaces/:namespaceId/mock-sets',
      responses: {
        200: z.array(z.custom<typeof mockSets.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/namespaces/:namespaceId/mock-sets',
      input: insertMockSetSchema.omit({ namespaceId: true }),
      responses: {
        201: z.custom<typeof mockSets.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/mock-sets/:id',
      responses: {
        200: z.custom<typeof mockSets.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/mock-sets/:id',
      input: z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        price: z.number().optional(),
        durationMinutes: z.number().optional(),
      }),
      responses: {
        200: z.custom<typeof mockSets.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    }
  },

  // === Sections ===
  sections: {
    list: {
      method: 'GET' as const,
      path: '/api/mock-sets/:mockSetId/sections',
      responses: {
        200: z.array(z.custom<typeof sections.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/mock-sets/:mockSetId/sections',
      input: insertSectionSchema.omit({ mockSetId: true }),
      responses: {
        201: z.custom<typeof sections.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/sections/:id',
      input: z.object({
        name: z.string().optional(),
        type: z.enum(["aptitude", "reasoning", "coding"]).optional(),
        order: z.number().optional(),
      }),
      responses: {
        200: z.custom<typeof sections.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/sections/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        403: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    }
  },

  // === Questions ===
  questions: {
    list: {
      method: 'GET' as const,
      path: '/api/mock-sets/:mockSetId/questions',
      responses: {
        200: z.array(z.custom<typeof questions.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/mock-sets/:mockSetId/questions',
      input: insertQuestionSchema.omit({ mockSetId: true }),
      responses: {
        201: z.custom<typeof questions.$inferSelect>(),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
      },
    }
  },

  // === Payments (Cashfree) ===
  payments: {
    createOrder: {
      method: 'POST' as const,
      path: '/api/payments/create-order',
      input: z.object({ mockSetId: z.number() }),
      responses: {
        200: z.object({
          orderId: z.string(),
          amount: z.number(),
          currency: z.string(),
          paymentSessionId: z.string().nullable(),
        }),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    verify: {
      method: 'POST' as const,
      path: '/api/payments/verify',
      input: z.object({
        orderId: z.string(),
        mockSetId: z.number(),
      }),
      responses: {
        200: z.object({ success: z.boolean(), purchaseId: z.number() }),
        400: errorSchemas.validation,
      },
    }
  },

  // === Purchases ===
  purchases: {
    list: {
      method: 'GET' as const,
      path: '/api/purchases',
      responses: {
        200: z.array(z.object({ mockSetId: z.number() })),
      },
    }
  },

  // === Scheduling ===
  schedules: {
    create: {
      method: 'POST' as const,
      path: '/api/schedules',
      input: insertScheduleSchema,
      responses: {
        201: z.custom<typeof schedules.$inferSelect>(),
        400: errorSchemas.validation,
        402: z.object({ message: z.string() }), // Payment required
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/schedules',
      responses: {
        200: z.array(z.custom<typeof schedules.$inferSelect & { mockSet: typeof mockSets.$inferSelect }>()),
      },
    }
  },

  // === Results ===
  results: {
    list: {
      method: 'GET' as const,
      path: '/api/results',
      responses: {
        200: z.array(z.object({
          scheduleId: z.number(),
          attemptId: z.number().nullable(),
          mockSetTitle: z.string(),
          mockSetId: z.number(),
          completedAt: z.string(),
          score: z.number(),
          totalQuestions: z.number(),
          durationMinutes: z.number(),
        })),
      },
    }
  },

  // === Exam Engine ===
  exam: {
    start: {
      method: 'POST' as const,
      path: '/api/exam/start',
      input: z.object({ scheduleId: z.number() }),
      responses: {
        200: z.object({ 
          attemptId: z.number(), 
          questions: z.array(z.custom<typeof questions.$inferSelect>()),
          sections: z.array(z.custom<typeof sections.$inferSelect>()).optional(),
          startedAt: z.string(),
          durationMinutes: z.number().optional()
        }),
        400: errorSchemas.validation,
        403: z.object({ message: z.string() }), // Not scheduled time yet
      },
    },
    submitAnswer: {
      method: 'POST' as const,
      path: '/api/exam/:attemptId/answer',
      input: z.object({ 
        questionId: z.number(), 
        answer: z.string() 
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    },
    updateProctoring: {
      method: 'POST' as const,
      path: '/api/exam/:attemptId/proctor',
      input: z.object({ action: z.enum(['tab_switch']) }),
      responses: {
        200: z.object({ warningCount: z.number(), autoSubmitted: z.boolean() }),
      },
    },
    submit: {
      method: 'POST' as const,
      path: '/api/exam/:attemptId/submit',
      input: z.object({}),
      responses: {
        200: z.object({ 
          score: z.number(), 
          totalQuestions: z.number(), 
          correctAnswers: z.number() 
        }),
      },
    }
  },

  // === Code Execution ===
  codeExecution: {
    run: {
      method: 'POST' as const,
      path: '/api/code/run',
      input: z.object({
        language: z.enum(["java", "python", "c", "cpp", "javascript"]),
        code: z.string(),
        input: z.string().optional(),
      }),
      responses: {
        200: z.object({
          success: z.boolean(),
          output: z.string(),
          error: z.string().optional(),
          executionTime: z.number().optional(),
        }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    },
    runTestCases: {
      method: 'POST' as const,
      path: '/api/code/test',
      input: z.object({
        language: z.enum(["java", "python", "c", "cpp", "javascript"]),
        code: z.string(),
        testCases: z.array(z.object({
          input: z.string(),
          expectedOutput: z.string(),
        })),
      }),
      responses: {
        200: z.object({
          passed: z.number(),
          total: z.number(),
          results: z.array(z.object({
            input: z.string(),
            expectedOutput: z.string(),
            actualOutput: z.string(),
            passed: z.boolean(),
            error: z.string().optional(),
          })),
        }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
