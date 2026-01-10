import { useNamespaces, useCreateNamespace } from "@/hooks/use-namespaces";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Plus, Folder, MoreVertical, Edit, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function Admin() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: namespaces, isLoading } = useNamespaces();
  const { mutate: createNamespace, isPending } = useCreateNamespace();

  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [open, setOpen] = useState(false);

  // Redirect if not admin or masterAdmin
  if (user && user.role !== "admin" && user.role !== "masterAdmin") {
    setLocation("/dashboard");
    return null;
  }

  const handleCreate = () => {
    createNamespace({ name, description: desc }, {
      onSuccess: () => {
        setOpen(false);
        setName("");
        setDesc("");
      }
    });
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Manage content, namespaces, and questions.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4" /> Create Namespace
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Namespace</DialogTitle>
              <DialogDescription>Create a category for mock sets.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Physics, JEE Mains" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Optional description..." />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreate} disabled={isPending || !name}>
                {isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {isLoading ? (
          <div>Loading...</div>
        ) : namespaces?.map((ns) => (
          <Link key={ns.id} href={`/admin/namespace/${ns.id}`}>
            <Card className="cursor-pointer hover:border-primary transition-all group">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="bg-muted p-2 rounded-lg group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <Folder className="w-5 h-5" />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Edit className="w-4 h-4 mr-2" /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <Trash className="w-4 h-4 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent className="pt-4">
                <CardTitle className="text-lg mb-1">{ns.name}</CardTitle>
                <CardDescription>{ns.description || "No description provided"}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
