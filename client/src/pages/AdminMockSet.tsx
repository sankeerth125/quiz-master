import { useRoute } from "wouter";
import { useMockSet, useQuestions, useCreateQuestion } from "@/hooks/use-mock-sets";
import { useState } from "react";
import { Plus, Check, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AdminMockSet() {
  const [, params] = useRoute("/admin/mock-set/:id");
  const id = parseInt(params?.id || "0");
  const { data: mockSet } = useMockSet(id);
  const { data: questions, isLoading } = useQuestions(id);
  const { mutate: createQuestion, isPending } = useCreateQuestion();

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
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-display font-bold">Manage Questions</h1>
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

      <div className="space-y-4">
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
      </div>
    </div>
  );
}
