import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export type SupportedLanguage = "java" | "python" | "c" | "cpp" | "javascript";

export interface CodeRunResult {
  success: boolean;
  output: string;
  error?: string;
  executionTime?: number;
}

export interface TestCaseResult {
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  error?: string;
}

export interface TestCasesResult {
  passed: number;
  total: number;
  results: TestCaseResult[];
}

export function useRunCode() {
  return useMutation<CodeRunResult, Error, { language: SupportedLanguage; code: string; input?: string }>({
    mutationFn: async (data) => {
      const res = await apiRequest("POST", "/api/code/run", data);
      return res.json();
    },
  });
}

export function useRunTestCases() {
  return useMutation<TestCasesResult, Error, { language: SupportedLanguage; code: string; testCases: { input: string; expectedOutput: string }[] }>({
    mutationFn: async (data) => {
      const res = await apiRequest("POST", "/api/code/test", data);
      return res.json();
    },
  });
}
