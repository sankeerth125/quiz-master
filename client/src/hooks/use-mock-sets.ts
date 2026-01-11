import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { insertMockSetSchema, insertQuestionSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useMockSets(namespaceId: number) {
  return useQuery({
    queryKey: [api.mockSets.list.path, namespaceId],
    queryFn: async () => {
      const url = buildUrl(api.mockSets.list.path, { namespaceId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch mock sets");
      return api.mockSets.list.responses[200].parse(await res.json());
    },
    enabled: !!namespaceId,
  });
}

export function useMockSet(id: number) {
  return useQuery({
    queryKey: [api.mockSets.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.mockSets.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch mock set");
      return api.mockSets.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateMockSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ namespaceId, ...data }: z.infer<typeof insertMockSetSchema> & { namespaceId: number }) => {
      const url = buildUrl(api.mockSets.create.path, { namespaceId });
      const res = await fetch(url, {
        method: api.mockSets.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to create mock set");
      return api.mockSets.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.mockSets.list.path, variables.namespaceId] });
      toast({ title: "Success", description: "Mock set created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useQuestions(mockSetId: number) {
  return useQuery({
    queryKey: [api.questions.list.path, mockSetId],
    queryFn: async () => {
      const url = buildUrl(api.questions.list.path, { mockSetId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch questions");
      return api.questions.list.responses[200].parse(await res.json());
    },
    enabled: !!mockSetId,
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ mockSetId, ...data }: z.infer<typeof insertQuestionSchema> & { mockSetId: number }) => {
      const url = buildUrl(api.questions.create.path, { mockSetId });
      const res = await fetch(url, {
        method: api.questions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to create question");
      return api.questions.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path, variables.mockSetId] });
      toast({ title: "Success", description: "Question added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useBulkUpdateQuestionMarks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ mockSetId, marks, negativeMarks }: { mockSetId: number; marks?: number; negativeMarks?: number }) => {
      const res = await fetch(`/api/mock-sets/${mockSetId}/questions/bulk-update`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marks, negativeMarks }),
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update questions");
      }
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.questions.list.path, variables.mockSetId] });
      toast({ title: "Success", description: data.message || "Questions updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateMockSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; title?: string; description?: string; price?: number; durationMinutes?: number }) => {
      const url = buildUrl(api.mockSets.update.path, { id });
      const res = await fetch(url, {
        method: api.mockSets.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update mock set");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.mockSets.get.path, variables.id] });
      queryClient.invalidateQueries({ queryKey: [api.mockSets.list.path] });
      toast({ title: "Saved", description: "Mock set updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useDeleteMockSet() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/mock-sets/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to delete mock set");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.mockSets.list.path] });
      toast({ title: "Deleted", description: "Mock set has been deleted." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useLeaderboard(mockSetId: number) {
  return useQuery({
    queryKey: ["/api/mock-sets/leaderboard", mockSetId],
    queryFn: async () => {
      const res = await fetch(`/api/mock-sets/${mockSetId}/leaderboard`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json() as Promise<Array<{
        rank: number;
        userId: string;
        userName: string;
        userEmail: string;
        score: number;
        totalQuestions: number;
        completedAt: string;
        durationSeconds: number;
      }>>;
    },
    enabled: !!mockSetId,
  });
}
