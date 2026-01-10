import { useRoute, useLocation } from "wouter";
import { useMockSet, useQuestions, useCreateQuestion, useDeleteMockSet, useUpdateMockSet, useLeaderboard } from "@/hooks/use-mock-sets";
import { useState } from "react";
import { Plus, Check, ListChecks, Trash2, Trophy, Clock, Medal, Settings, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function AdminMockSet() {
  const [, params] = useRoute("/admin/mock-set/:id");
  const [, setLocation] = useLocation();
  const id = parseInt(params?.id || "0");
  const { data: mockSet } = useMockSet(id);
  const { data: questions, isLoading } = useQuestions(id);
  const { mutate: createQuestion, isPending } = useCreateQuestion();
  const { mutate: deleteMockSet, isPending: isDeleting } = useDeleteMockSet();
  const { mutate: updateMockSet, isPending: isUpdating } = useUpdateMockSet();
  const { data: leaderboard, isLoading: isLoadingLeaderboard } = useLeaderboard(id);
  const [activeTab, setActiveTab] = useState("questions");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", description: "", price: 0, durationMinutes: 60 });

  const handleDelete = () => {
    deleteMockSet(id, {
      onSuccess: () => {
        setLocation("/admin");
      }
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const [open, setOpen] = useState(false);
  const [qType, setQType] = useState<"MCQ" | "NAT">("MCQ");
  const [qText, setQText] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correct, setCorrect] = useState("");
  const [marks, setMarks] = useState(1);

  const handleCreate = () => {
    // Basic validation
    if (!qText || !correct) return;
    
    createQuestion({
      mockSetId: id,
      type: qType,
      questionText: qText,
      options: qType === "MCQ" ? options : null,
      correctAnswer: correct,
      marks
    }, {
      onSuccess: () => {
        setOpen(false);
        setQText("");
        setOptions(["", "", "", ""]);
        setCorrect("");
      }
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-sm text-muted-foreground mb-2">Mock Set / {mockSet?.title}</div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-display font-bold">Manage Mock Test</h1>
          <div className="flex gap-2">
            <Dialog open={editOpen} onOpenChange={(open) => {
              if (!mockSet) return; // Prevent opening if data not loaded
              setEditOpen(open);
              if (open) {
                setEditForm({
                  title: mockSet.title,
                  description: mockSet.description || "",
                  price: mockSet.price,
                  durationMinutes: mockSet.durationMinutes
                });
              }
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2" disabled={!mockSet} data-testid="button-edit-mockset">
                  <Settings className="w-4 h-4" /> Edit Details
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit Mock Test</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Title</Label>
                    <Input 
                      value={editForm.title} 
                      onChange={e => setEditForm({...editForm, title: e.target.value})} 
                      data-testid="input-edit-title"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Description</Label>
                    <Textarea 
                      value={editForm.description} 
                      onChange={e => setEditForm({...editForm, description: e.target.value})} 
                      data-testid="input-edit-description"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        <IndianRupee className="w-4 h-4" /> Price (₹ INR)
                      </Label>
                      <Input 
                        type="number" 
                        value={editForm.price} 
                        onChange={e => setEditForm({...editForm, price: parseFloat(e.target.value) || 0})} 
                        data-testid="input-edit-price"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="flex items-center gap-1">
                        <Clock className="w-4 h-4" /> Duration (min)
                      </Label>
                      <Input 
                        type="number" 
                        value={editForm.durationMinutes} 
                        onChange={e => setEditForm({...editForm, durationMinutes: parseInt(e.target.value) || 60})} 
                        data-testid="input-edit-duration"
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    onClick={() => {
                      updateMockSet({ id, ...editForm }, {
                        onSuccess: () => setEditOpen(false)
                      });
                    }} 
                    disabled={isUpdating || !editForm.title || editForm.price < 0 || editForm.durationMinutes <= 0}
                    data-testid="button-save-edit"
                  >
                    {isUpdating ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="gap-2 text-destructive hover:text-destructive" data-testid="button-delete-mockset">
                  <Trash2 className="w-4 h-4" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Mock Test?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this mock test, all questions, and all related exam data. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="w-4 h-4" /> Add Question
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Question</DialogTitle>
              </DialogHeader>
              
              <Tabs value={qType} onValueChange={(v) => setQType(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="MCQ">Multiple Choice</TabsTrigger>
                  <TabsTrigger value="NAT">Numerical Answer</TabsTrigger>
                </TabsList>

                <div className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label>Question Text</Label>
                    <Textarea 
                      value={qText} 
                      onChange={e => setQText(e.target.value)} 
                      placeholder="Enter the question..." 
                      className="min-h-[100px]"
                    />
                  </div>

                  <TabsContent value="MCQ" className="space-y-4 mt-0">
                    <Label>Options</Label>
                    {options.map((opt, idx) => (
                      <div key={idx} className="flex gap-2">
                        <div className="flex-none w-8 h-10 flex items-center justify-center bg-muted rounded font-bold text-sm">
                          {String.fromCharCode(65 + idx)}
                        </div>
                        <Input 
                          value={opt} 
                          onChange={e => {
                            const newOpts = [...options];
                            newOpts[idx] = e.target.value;
                            setOptions(newOpts);
                          }} 
                          placeholder={`Option ${idx + 1}`} 
                        />
                      </div>
                    ))}
                    <div className="space-y-2">
                      <Label>Correct Option (0-3)</Label>
                      <Select onValueChange={setCorrect}>
                         <SelectTrigger>
                           <SelectValue placeholder="Select correct answer" />
                         </SelectTrigger>
                         <SelectContent>
                           {options.map((opt, idx) => (
                             <SelectItem key={idx} value={opt || `opt-${idx}`}>Option {String.fromCharCode(65 + idx)}</SelectItem>
                           ))}
                         </SelectContent>
                      </Select>
                    </div>
                  </TabsContent>

                  <TabsContent value="NAT" className="space-y-4 mt-0">
                    <div className="space-y-2">
                      <Label>Correct Numerical Answer</Label>
                      <Input 
                        value={correct} 
                        onChange={e => setCorrect(e.target.value)} 
                        placeholder="e.g. 10.5" 
                      />
                    </div>
                  </TabsContent>

                  <div className="space-y-2">
                    <Label>Marks</Label>
                    <Input 
                      type="number" 
                      value={marks} 
                      onChange={e => setMarks(parseInt(e.target.value))} 
                    />
                  </div>
                </div>
              </Tabs>

              <DialogFooter>
                <Button onClick={handleCreate} disabled={isPending}>Save Question</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="questions" className="gap-2">
            <ListChecks className="w-4 h-4" /> Questions ({questions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="gap-2">
            <Trophy className="w-4 h-4" /> Leaderboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="questions" className="space-y-4">
          {isLoading ? (
            <div>Loading questions...</div>
          ) : questions?.map((q, idx) => (
          <Card key={q.id}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                 <div className="font-bold text-lg flex gap-3">
                   <span className="text-muted-foreground">Q{idx + 1}.</span>
                   <span>{q.questionText}</span>
                 </div>
                 <div className="bg-primary/10 text-primary px-2 py-1 rounded text-xs font-bold">
                   {q.type} • {q.marks} Marks
                 </div>
              </div>
            </CardHeader>
            <CardContent>
              {q.type === "MCQ" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  {(q.options as string[])?.map((opt, i) => (
                    <div 
                      key={i} 
                      className={`p-3 rounded-lg border text-sm flex items-center justify-between ${
                        opt === q.correctAnswer 
                          ? "bg-green-50 border-green-200 text-green-800" 
                          : "bg-muted/20 border-transparent"
                      }`}
                    >
                      <span className="flex gap-2">
                        <span className="font-bold">{String.fromCharCode(65 + i)}.</span> {opt}
                      </span>
                      {opt === q.correctAnswer && <Check className="w-4 h-4" />}
                    </div>
                  ))}
                </div>
              )}
              {q.type === "NAT" && (
                <div className="mt-2 text-sm text-muted-foreground bg-muted/20 p-3 rounded-lg border border-transparent inline-block">
                  Correct Answer: <span className="font-mono font-bold text-foreground">{q.correctAnswer}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-4">
          {isLoadingLeaderboard ? (
            <div className="text-muted-foreground">Loading leaderboard...</div>
          ) : leaderboard && leaderboard.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  Test Rankings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {leaderboard.map((entry) => (
                    <div 
                      key={entry.userId} 
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        entry.rank === 1 ? "bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20" :
                        entry.rank === 2 ? "bg-gray-50 border-gray-200 dark:bg-gray-800/20" :
                        entry.rank === 3 ? "bg-orange-50 border-orange-200 dark:bg-orange-900/20" :
                        "bg-muted/20"
                      }`}
                      data-testid={`leaderboard-entry-${entry.rank}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold ${
                          entry.rank === 1 ? "bg-yellow-500 text-white" :
                          entry.rank === 2 ? "bg-gray-400 text-white" :
                          entry.rank === 3 ? "bg-orange-500 text-white" :
                          "bg-muted text-muted-foreground"
                        }`}>
                          {entry.rank <= 3 ? <Medal className="w-4 h-4" /> : entry.rank}
                        </div>
                        <div>
                          <div className="font-medium">{entry.userName}</div>
                          <div className="text-sm text-muted-foreground">{entry.userEmail}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-right">
                        <div>
                          <div className="font-bold text-lg">{entry.score}/{entry.totalQuestions}</div>
                          <div className="text-xs text-muted-foreground">Score</div>
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(entry.durationSeconds)}
                          </div>
                          <div className="text-xs text-muted-foreground">Time Taken</div>
                        </div>
                        {entry.completedAt && (
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(entry.completedAt), "PP")}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Trophy className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium">No one has completed this test yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
