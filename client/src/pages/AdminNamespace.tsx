import { useRoute } from "wouter";
import { useMockSets, useCreateMockSet } from "@/hooks/use-mock-sets";
import { useNamespace } from "@/hooks/use-namespaces";
import { useState } from "react";
import { Link } from "wouter";
import { Plus, FileText, Clock, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

export default function AdminNamespace() {
  const [, params] = useRoute("/admin/namespace/:id");
  const id = parseInt(params?.id || "0");
  const { data: namespace } = useNamespace(id);
  const { data: mockSets, isLoading } = useMockSets(id);
  const { mutate: createMockSet, isPending } = useCreateMockSet();

  const [form, setForm] = useState({ title: "", description: "", price: 0, durationMinutes: 60 });
  const [open, setOpen] = useState(false);

  const handleCreate = () => {
    createMockSet({ ...form, namespaceId: id }, {
      onSuccess: () => {
        setOpen(false);
        setForm({ title: "", description: "", price: 0, durationMinutes: 60 });
      }
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-sm text-muted-foreground mb-2">Namespace / {namespace?.name}</div>
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-display font-bold">{namespace?.name} Mock Sets</h1>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> New Mock Set
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Mock Set</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Title</Label>
                  <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Price (₹ INR)</Label>
                    <Input type="number" value={form.price} onChange={e => setForm({...form, price: parseFloat(e.target.value)})} />
                  </div>
                  <div className="grid gap-2">
                    <Label>Duration (min)</Label>
                    <Input type="number" value={form.durationMinutes} onChange={e => setForm({...form, durationMinutes: parseInt(e.target.value)})} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={isPending || !form.title}>
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div>Loading...</div>
        ) : mockSets?.map((set) => (
          <Link key={set.id} href={`/admin/mock-set/${set.id}`}>
            <Card className="cursor-pointer hover:border-primary transition-all h-full flex flex-col">
              <CardHeader>
                <CardTitle>{set.title}</CardTitle>
                <CardDescription className="line-clamp-2">{set.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {set.durationMinutes}m</span>
                <span className="flex items-center gap-1"><IndianRupee className="w-4 h-4" /> {set.price}</span>
              </CardContent>
              <CardFooter className="pt-2">
                 <Button variant="secondary" className="w-full">Manage Questions</Button>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
