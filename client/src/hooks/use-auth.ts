import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@shared/models/auth";

interface UserWithRole extends User {
  role: "masterAdmin" | "admin" | "user";
}

async function fetchUser(): Promise<UserWithRole | null> {
  // First check if authenticated via auth endpoint
  const authResponse = await fetch("/api/auth/user", {
    credentials: "include",
  });

  if (authResponse.status === 401) {
    return null;
  }

  if (!authResponse.ok) {
    throw new Error(`${authResponse.status}: ${authResponse.statusText}`);
  }

  // Now get user with role from /api/me
  const meResponse = await fetch("/api/me", {
    credentials: "include",
  });

  if (meResponse.status === 401) {
    return null;
  }

  if (!meResponse.ok) {
    throw new Error(`${meResponse.status}: ${meResponse.statusText}`);
  }

  return meResponse.json();
}

async function logout(): Promise<void> {
  window.location.href = "/api/logout";
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery<UserWithRole | null>({
    queryKey: ["/api/me"],
    queryFn: fetchUser,
    retry: false,
    staleTime: 0, // Always fetch fresh data
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(["/api/me"], null);
    },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
