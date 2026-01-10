import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Section } from "@shared/schema";

export function useSections(mockSetId: number) {
  return useQuery<Section[]>({
    queryKey: ["/api/mock-sets", mockSetId, "sections"],
    queryFn: async () => {
      const res = await fetch(`/api/mock-sets/${mockSetId}/sections`);
      if (!res.ok) throw new Error("Failed to fetch sections");
      return res.json();
    },
    enabled: mockSetId > 0,
  });
}

export function useCreateSection() {
  return useMutation({
    mutationFn: async (data: { mockSetId: number; name: string; type: "aptitude" | "reasoning" | "coding"; order?: number }) => {
      const res = await apiRequest("POST", `/api/mock-sets/${data.mockSetId}/sections`, {
        name: data.name,
        type: data.type,
        order: data.order || 0,
      });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mock-sets", variables.mockSetId, "sections"] });
    },
    onError: (error) => {
      console.error("Failed to create section:", error);
    },
  });
}

export function useUpdateSection() {
  return useMutation({
    mutationFn: async (data: { id: number; mockSetId: number; name?: string; type?: "aptitude" | "reasoning" | "coding"; order?: number }) => {
      const { id, mockSetId, ...updateData } = data;
      const res = await apiRequest("PATCH", `/api/sections/${id}`, updateData);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mock-sets", variables.mockSetId, "sections"] });
    },
  });
}

export function useDeleteSection() {
  return useMutation({
    mutationFn: async (data: { id: number; mockSetId: number }) => {
      const res = await apiRequest("DELETE", `/api/sections/${data.id}`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mock-sets", variables.mockSetId, "sections"] });
    },
  });
}
