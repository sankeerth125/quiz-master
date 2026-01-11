import { useRoute, useLocation } from "wouter";
import { useMockSet, useQuestions, useCreateQuestion, useDeleteMockSet, useUpdateMockSet, useLeaderboard, useBulkUpdateQuestionMarks } from "@/hooks/use-mock-sets";
import { useSections, useCreateSection, useDeleteSection } from "@/hooks/use-sections";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Plus, Check, ListChecks, Trash2, Trophy, Clock, Medal, Settings, IndianRupee, Code, Brain, Calculator, Layers, Wand2 } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";

export default function AdminMockSet() {
  const [, params] = useRoute("/admin/mock-set/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const id = parseInt(params?.id || "0");
  const { data: mockSet } = useMockSet(id);
  const { data: questions, isLoading } = useQuestions(id);
  const { data: sections, isLoading: isLoadingSections } = useSections(id);
  const { mutate: createQuestion, isPending } = useCreateQuestion();
  const { mutate: deleteMockSet, isPending: isDeleting } = useDeleteMockSet();
  const { mutate: updateMockSet, isPending: isUpdating } = useUpdateMockSet();
  const { mutate: createSection, isPending: isCreatingSection } = useCreateSection();
  const { mutate: deleteSection, isPending: isDeletingSection } = useDeleteSection();
  const { mutate: bulkUpdateMarks, isPending: isBulkUpdating } = useBulkUpdateQuestionMarks();
  const { data: leaderboard, isLoading: isLoadingLeaderboard } = useLeaderboard(id);
  const [activeTab, setActiveTab] = useState("questions");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", description: "", price: 0, durationMinutes: 60 });
  
  // Bulk update state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkMarks, setBulkMarks] = useState<number | undefined>(undefined);
  const [bulkNegativeMarks, setBulkNegativeMarks] = useState<number | undefined>(undefined);
  
  // Section creation state
  const [sectionOpen, setSectionOpen] = useState(false);
  const [sectionName, setSectionName] = useState("");
  const [sectionType, setSectionType] = useState<"aptitude" | "reasoning" | "coding">("aptitude");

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
  const [qType, setQType] = useState<"MCQ" | "NAT" | "CODING">("MCQ");
  const [qText, setQText] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correct, setCorrect] = useState("");
  const [marks, setMarks] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [sectionId, setSectionId] = useState<number | null>(null);
  
  // Coding question state
  const [testCases, setTestCases] = useState<{input: string; expectedOutput: string}[]>([{input: "", expectedOutput: ""}]);
  const [allowedLanguages, setAllowedLanguages] = useState<string[]>(["java", "python", "c", "cpp", "javascript"]);
  const [codeTemplate, setCodeTemplate] = useState<{[key: string]: string}>({
    java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Your code here\n    }\n}",
    python: "# Your code here\n",
    c: "#include <stdio.h>\n\nint main() {\n    // Your code here\n    return 0;\n}",
    cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Your code here\n    return 0;\n}",
    javascript: "// Your code here\n"
  });

  const handleCreateSection = () => {
    if (!sectionName.trim()) return;
    createSection({ mockSetId: id, name: sectionName, type: sectionType }, {
      onSuccess: () => {
        setSectionOpen(false);
        setSectionName("");
        setSectionType("aptitude");
        toast({ title: "Section created successfully" });
      },
      onError: (error: any) => {
        toast({ 
          title: "Failed to create section", 
          description: error.message || "Please try again",
          variant: "destructive"
        });
      }
    });
  };

  const getSectionIcon = (type: string) => {
    switch (type) {
      case "aptitude": return <Calculator className="w-4 h-4" />;
      case "reasoning": return <Brain className="w-4 h-4" />;
      case "coding": return <Code className="w-4 h-4" />;
      default: return <Layers className="w-4 h-4" />;
    }
  };

  const handleCreate = () => {
    // Basic validation
    if (!qText) return;
    if (qType !== "CODING" && !correct) return;
    if (qType === "CODING" && testCases.length === 0) return;
    
    createQuestion({
      mockSetId: id,
      sectionId: sectionId,
      type: qType,
      questionText: qText,
      options: qType === "MCQ" ? options : null,
      correctAnswer: qType === "CODING" ? "CODE_EXECUTION" : correct,
      marks,
      negativeMarks,
      ...(qType === "CODING" ? {
        codeTemplate,
        testCases,
        allowedLanguages
      } : {})
    }, {
      onSuccess: () => {
        setOpen(false);
        setQText("");
        setOptions(["", "", "", ""]);
        setCorrect("");
        setSectionId(null);
        setNegativeMarks(0);
        setTestCases([{input: "", expectedOutput: ""}]);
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
                <TabsList className="grid w-full grid-cols-3 mb-4">
                  <TabsTrigger value="MCQ">Multiple Choice</TabsTrigger>
                  <TabsTrigger value="NAT">Numerical Answer</TabsTrigger>
                  <TabsTrigger value="CODING">Coding</TabsTrigger>
                </TabsList>

                <div className="space-y-4 py-2">
                  {sections && sections.length > 0 && (
                    <div className="space-y-2">
                      <Label>Section (Optional)</Label>
                      <Select value={sectionId?.toString() || "none"} onValueChange={(v) => setSectionId(v === "none" ? null : parseInt(v))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select section" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Section</SelectItem>
                          {sections.map(s => (
                            <SelectItem key={s.id} value={s.id.toString()}>
                              <div className="flex items-center gap-2">{getSectionIcon(s.type)} {s.name}</div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>{qType === "CODING" ? "Problem Statement" : "Question Text"}</Label>
                    <Textarea 
                      value={qText} 
                      onChange={e => setQText(e.target.value)} 
                      placeholder={qType === "CODING" ? "Describe the coding problem..." : "Enter the question..."} 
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

                  <TabsContent value="CODING" className="space-y-4 mt-0">
                    <div className="space-y-2">
                      <Label>Allowed Languages</Label>
                      <div className="flex flex-wrap gap-3">
                        {[
                          { id: "java", label: "Java" },
                          { id: "python", label: "Python" },
                          { id: "c", label: "C" },
                          { id: "cpp", label: "C++" },
                          { id: "javascript", label: "JavaScript" }
                        ].map(lang => (
                          <div key={lang.id} className="flex items-center space-x-2">
                            <Checkbox 
                              id={lang.id} 
                              checked={allowedLanguages.includes(lang.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setAllowedLanguages([...allowedLanguages, lang.id]);
                                } else {
                                  setAllowedLanguages(allowedLanguages.filter(l => l !== lang.id));
                                }
                              }}
                            />
                            <label htmlFor={lang.id} className="text-sm font-medium">{lang.label}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Test Cases</Label>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => setTestCases([...testCases, {input: "", expectedOutput: ""}])}
                        >
                          <Plus className="w-3 h-3 mr-1" /> Add Test Case
                        </Button>
                      </div>
                      <div className="space-y-3 max-h-[200px] overflow-y-auto">
                        {testCases.map((tc, idx) => (
                          <div key={idx} className="grid grid-cols-2 gap-2 p-3 border rounded-lg bg-muted/30">
                            <div className="space-y-1">
                              <Label className="text-xs">Input</Label>
                              <Textarea 
                                value={tc.input}
                                onChange={e => {
                                  const newTcs = [...testCases];
                                  newTcs[idx].input = e.target.value;
                                  setTestCases(newTcs);
                                }}
                                placeholder="Input data"
                                className="h-20 text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Expected Output</Label>
                              <Textarea 
                                value={tc.expectedOutput}
                                onChange={e => {
                                  const newTcs = [...testCases];
                                  newTcs[idx].expectedOutput = e.target.value;
                                  setTestCases(newTcs);
                                }}
                                placeholder="Expected output"
                                className="h-20 text-sm"
                              />
                            </div>
                            {testCases.length > 1 && (
                              <Button 
                                type="button" 
                                variant="ghost" 
                                size="sm"
                                className="col-span-2 text-destructive hover:text-destructive"
                                onClick={() => setTestCases(testCases.filter((_, i) => i !== idx))}
                              >
                                <Trash2 className="w-3 h-3 mr-1" /> Remove
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Marks</Label>
                      <Input 
                        type="number" 
                        value={marks} 
                        onChange={e => setMarks(parseInt(e.target.value) || 1)} 
                        min={1}
                        data-testid="input-question-marks"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Negative Marks</Label>
                      <Input 
                        type="number" 
                        step="0.25"
                        value={negativeMarks} 
                        onChange={e => setNegativeMarks(parseFloat(e.target.value) || 0)} 
                        min={0}
                        placeholder="e.g. 0.25"
                        data-testid="input-question-negative-marks"
                      />
                      <p className="text-xs text-muted-foreground">Deducted for wrong answers only</p>
                    </div>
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
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="sections" className="gap-2">
            <Layers className="w-4 h-4" /> Sections ({sections?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="questions" className="gap-2">
            <ListChecks className="w-4 h-4" /> Questions ({questions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="gap-2">
            <Trophy className="w-4 h-4" /> Leaderboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sections" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <p className="text-muted-foreground">Organize your test into sections like Aptitude, Reasoning, or Coding</p>
            <Dialog open={sectionOpen} onOpenChange={setSectionOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2" data-testid="button-add-section">
                  <Plus className="w-4 h-4" /> Add Section
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Section</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Section Name</Label>
                    <Input 
                      value={sectionName} 
                      onChange={e => setSectionName(e.target.value)} 
                      placeholder="e.g. Quantitative Aptitude"
                      data-testid="input-section-name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Section Type</Label>
                    <Select value={sectionType} onValueChange={(v: "aptitude" | "reasoning" | "coding") => setSectionType(v)}>
                      <SelectTrigger data-testid="select-section-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aptitude">
                          <div className="flex items-center gap-2"><Calculator className="w-4 h-4" /> Aptitude</div>
                        </SelectItem>
                        <SelectItem value="reasoning">
                          <div className="flex items-center gap-2"><Brain className="w-4 h-4" /> Reasoning</div>
                        </SelectItem>
                        <SelectItem value="coding">
                          <div className="flex items-center gap-2"><Code className="w-4 h-4" /> Coding</div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateSection} disabled={isCreatingSection || !sectionName.trim()} data-testid="button-save-section">
                    {isCreatingSection ? "Creating..." : "Create Section"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          
          {isLoadingSections ? (
            <div className="text-muted-foreground">Loading sections...</div>
          ) : sections && sections.length > 0 ? (
            <div className="grid gap-4">
              {sections.map((section) => (
                <Card key={section.id} data-testid={`section-card-${section.id}`}>
                  <CardHeader className="flex flex-row items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        section.type === "aptitude" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" :
                        section.type === "reasoning" ? "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" :
                        "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                      }`}>
                        {getSectionIcon(section.type)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{section.name}</CardTitle>
                        <div className="text-sm text-muted-foreground capitalize">{section.type} Section</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {questions?.filter(q => q.sectionId === section.id).length || 0} Questions
                      </Badge>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Section?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete the section. Questions in this section will be moved to "No Section".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteSection({ id: section.id, mockSetId: id })}
                              disabled={isDeletingSection}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Layers className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium">No sections yet</p>
                <p className="text-sm text-muted-foreground">Create sections to organize your test questions</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="questions" className="space-y-4">
          {questions && questions.length > 0 && (
            <div className="flex justify-end mb-4">
              <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2" data-testid="button-bulk-update">
                    <Wand2 className="w-4 h-4" /> Bulk Update Marks
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Bulk Update All Questions</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <p className="text-sm text-muted-foreground">
                      Update marks for all {questions.length} questions at once. Leave a field empty to keep current values.
                    </p>
                    <div className="grid gap-2">
                      <Label>Set Marks for All Questions</Label>
                      <Input 
                        type="number" 
                        min={1}
                        placeholder="e.g. 1, 2, 4"
                        value={bulkMarks ?? ""} 
                        onChange={e => setBulkMarks(e.target.value ? parseInt(e.target.value) : undefined)} 
                        data-testid="input-bulk-marks"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Set Negative Marks for All Questions</Label>
                      <Input 
                        type="number" 
                        step="0.25"
                        min={0}
                        placeholder="e.g. 0.25, 0.5, 1"
                        value={bulkNegativeMarks ?? ""} 
                        onChange={e => setBulkNegativeMarks(e.target.value ? parseFloat(e.target.value) : undefined)} 
                        data-testid="input-bulk-negative-marks"
                      />
                      <p className="text-xs text-muted-foreground">Deducted only for wrong answers, not skipped questions</p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setBulkOpen(false);
                        setBulkMarks(undefined);
                        setBulkNegativeMarks(undefined);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => {
                        bulkUpdateMarks({ 
                          mockSetId: id, 
                          marks: bulkMarks, 
                          negativeMarks: bulkNegativeMarks 
                        }, {
                          onSuccess: () => {
                            setBulkOpen(false);
                            setBulkMarks(undefined);
                            setBulkNegativeMarks(undefined);
                          }
                        });
                      }} 
                      disabled={isBulkUpdating || (bulkMarks === undefined && bulkNegativeMarks === undefined)}
                      data-testid="button-apply-bulk-update"
                    >
                      {isBulkUpdating ? "Updating..." : "Apply to All Questions"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}
          {isLoading ? (
            <div>Loading questions...</div>
          ) : questions?.map((q, idx) => {
            const section = sections?.find(s => s.id === q.sectionId);
            return (
            <Card key={q.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                   <div className="font-bold text-lg flex gap-3">
                     <span className="text-muted-foreground">Q{idx + 1}.</span>
                     <span>{q.questionText}</span>
                   </div>
                   <div className="flex items-center gap-2">
                     {section && (
                       <Badge variant="outline" className="gap-1">
                         {getSectionIcon(section.type)} {section.name}
                       </Badge>
                     )}
                     <div className={`px-2 py-1 rounded text-xs font-bold ${
                       q.type === "CODING" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                       "bg-primary/10 text-primary"
                     }`}>
                       {q.type === "CODING" ? <><Code className="w-3 h-3 inline mr-1" />Coding</> : q.type} • {q.marks} Marks
                       {q.negativeMarks && q.negativeMarks > 0 && (
                         <span className="text-destructive ml-1">(-{q.negativeMarks})</span>
                       )}
                     </div>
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
                            ? "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300" 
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
                {q.type === "CODING" && (
                  <div className="mt-2 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <span className="text-sm text-muted-foreground">Languages:</span>
                      {(q.allowedLanguages as string[] || []).map(lang => (
                        <Badge key={lang} variant="secondary" className="text-xs">{lang}</Badge>
                      ))}
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Test Cases:</span>{" "}
                      <span className="font-medium">{(q.testCases as any[] || []).length} test case(s)</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )})}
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
