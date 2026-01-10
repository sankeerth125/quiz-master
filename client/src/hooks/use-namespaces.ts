import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { insertNamespaceSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

export function useNamespaces() {
  return useQuery({
    queryKey: [api.namespaces.list.path],
    queryFn: async () => {
      const res = await fetch(api.namespaces.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch namespaces");
      return api.namespaces.list.responses[200].parse(await res.json());
    },
  });
}

export function useNamespace(id: number) {
  return useQuery({
    queryKey: [api.namespaces.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.namespaces.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch namespace");
      return api.namespaces.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateNamespace() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: z.infer<typeof insertNamespaceSchema>) => {
      const res = await fetch(api.namespaces.create.path, {
        method: api.namespaces.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 403) throw new Error("Unauthorized");
        const error = await res.json();
        throw new Error(error.message || "Failed to create namespace");
      }
      return api.namespaces.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.namespaces.list.path] });
      toast({ title: "Success", description: "Namespace created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateNamespace() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { name?: string; description?: string } }) => {
      const url = buildUrl(api.namespaces.update.path, { id });
      const res = await apiRequest(api.namespaces.update.method, url, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.namespaces.list.path] });
      toast({ title: "Success", description: "Namespace updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}

export function useDeleteNamespace() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.namespaces.delete.path, { id });
      const res = await apiRequest(api.namespaces.delete.method, url);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.namespaces.list.path] });
      toast({ title: "Success", description: "Namespace deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}
