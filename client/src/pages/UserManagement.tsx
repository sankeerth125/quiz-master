import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Users, Shield, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface UserData {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: "masterAdmin" | "admin" | "user";
  createdAt: string | null;
}

export default function UserManagement() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: users, isLoading } = useQuery<UserData[]>({
    queryKey: ["/api/users"],
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PATCH", `/api/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Role Updated", description: "User role has been changed." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  if (user?.role !== "masterAdmin") {
    setLocation("/dashboard");
    return null;
  }

  if (isLoading) return <div className="p-8">Loading users...</div>;

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "masterAdmin": return <ShieldCheck className="w-4 h-4 text-purple-500" />;
      case "admin": return <Shield className="w-4 h-4 text-blue-500" />;
      default: return <User className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "masterAdmin":
        return <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">Master Admin</Badge>;
      case "admin":
        return <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">Admin</Badge>;
      default:
        return <Badge variant="secondary">User</Badge>;
    }
  };

  const getInitials = (user: UserData) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.firstName) {
      return user.firstName[0].toUpperCase();
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };
  
  const getDisplayName = (user: UserData) => {
    if (user.firstName) {
      return `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`;
    }
    return user.email || "User";
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center gap-3">
          <Users className="w-8 h-8 text-primary" />
          User Management
        </h1>
        <p className="text-muted-foreground mt-1 text-sm md:text-base">
          Manage user roles and permissions. Only you (Master Admin) can promote users to admin.
        </p>
      </div>

      <div className="grid gap-4">
        {users?.map((u) => (
          <Card key={u.id} className="overflow-hidden" data-testid={`card-user-${u.id}`}>
            <CardContent className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">
                      {getInitials(u)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {getRoleIcon(u.role)}
                      <span className="font-medium">
                        {getDisplayName(u)}
                      </span>
                      {getRoleBadge(u.role)}
                    </div>
                    {u.email && <p className="text-sm text-muted-foreground">{u.email}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-16 md:ml-0">
                  {u.role === "masterAdmin" ? (
                    <span className="text-sm text-muted-foreground italic">Cannot change</span>
                  ) : u.role === "admin" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateRoleMutation.mutate({ userId: u.id, role: "user" })}
                      disabled={updateRoleMutation.isPending}
                      data-testid={`button-demote-${u.id}`}
                    >
                      Remove Admin
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => updateRoleMutation.mutate({ userId: u.id, role: "admin" })}
                      disabled={updateRoleMutation.isPending}
                      data-testid={`button-promote-${u.id}`}
                    >
                      Make Admin
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {(!users || users.length === 0) && (
          <Card className="bg-muted/50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
              <p className="text-muted-foreground font-medium">No users found</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
