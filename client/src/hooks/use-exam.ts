import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { insertScheduleSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useLocation } from "wouter";

// --- Schedules ---

export function useSchedules() {
  return useQuery({
    queryKey: [api.schedules.list.path],
    queryFn: async () => {
      const res = await fetch(api.schedules.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch schedules");
      return api.schedules.list.responses[200].parse(await res.json());
    },
  });
}

// --- Results ---

export function useResults() {
  return useQuery({
    queryKey: [api.results.list.path],
    queryFn: async () => {
      const res = await fetch(api.results.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch results");
      return api.results.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateSchedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: z.infer<typeof insertScheduleSchema>) => {
      const res = await fetch(api.schedules.create.path, {
        method: api.schedules.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 402) throw new Error("Payment required. Please purchase this mock set first.");
        const err = await res.json();
        throw new Error(err.message || "Failed to schedule exam");
      }
      return api.schedules.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.schedules.list.path] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useCancelSchedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (scheduleId: number) => {
      const res = await fetch(`/api/schedules/${scheduleId}/cancel`, {
        method: "POST",
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to cancel schedule");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.schedules.list.path] });
      toast({ title: "Cancelled", description: "Your exam has been cancelled." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

// --- Exam Execution ---

export function useStartExam() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (scheduleId: number) => {
      const res = await fetch(api.exam.start.path, {
        method: api.exam.start.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId }),
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to start exam");
      }
      return api.exam.start.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      sessionStorage.setItem(`exam_${data.attemptId}`, JSON.stringify({
        questions: data.questions,
        sections: data.sections || [],
        startedAt: data.startedAt,
        durationMinutes: data.durationMinutes || 45,
      }));
      toast({ title: "Exam Started", description: "Good luck!" });
      setLocation(`/exam/${data.attemptId}`);
    },
    onError: (error: Error) => {
      toast({ title: "Cannot Start Exam", description: error.message, variant: "destructive" });
    },
  });
}

export function useSubmitAnswer() {
  return useMutation({
    mutationFn: async ({ attemptId, questionId, answer }: { attemptId: number; questionId: number; answer: string }) => {
      const url = buildUrl(api.exam.submitAnswer.path, { attemptId });
      const res = await fetch(url, {
        method: api.exam.submitAnswer.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, answer }),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to save answer");
      return api.exam.submitAnswer.responses[200].parse(await res.json());
    },
  });
}

export function useProctorAction() {
  return useMutation({
    mutationFn: async ({ attemptId, action }: { attemptId: number; action: "tab_switch" }) => {
      const url = buildUrl(api.exam.updateProctoring.path, { attemptId });
      const res = await fetch(url, {
        method: api.exam.updateProctoring.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to report proctor action");
      return api.exam.updateProctoring.responses[200].parse(await res.json());
    }
  });
}

export function useSubmitExam() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (attemptId: number) => {
      const url = buildUrl(api.exam.submit.path, { attemptId });
      const res = await fetch(url, {
        method: api.exam.submit.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to submit exam");
      return api.exam.submit.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      toast({ title: "Exam Submitted", description: `You scored ${data.score}/${data.totalQuestions}` });
      // In a real app, redirect to a results page. For now, maybe back to dashboard.
      setLocation("/dashboard"); 
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}
