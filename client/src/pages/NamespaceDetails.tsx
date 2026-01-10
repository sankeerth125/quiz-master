import { useRoute, Link, useLocation } from "wouter";
import { useMockSets } from "@/hooks/use-mock-sets";
import { useCreateSchedule, useStartExam } from "@/hooks/use-exam";
import { usePurchaseMockSet as usePurchase, usePurchases } from "@/hooks/use-payments";
import { useAuth } from "@/hooks/use-auth";
import { Clock, Calendar, Lock, Eye, Play, LogIn, Upload, FileJson, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, ChangeEvent, useRef } from "react";
import type { DragEvent } from "react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function NamespaceDetails() {
  const [, params] = useRoute("/namespace/:id");
  const [, setLocation] = useLocation();
  const namespaceId = parseInt(params?.id || "0");
  const { data: mockSets, isLoading } = useMockSets(namespaceId);
  const { data: purchases } = usePurchases();
  const { mutate: purchase, isPending: isPurchasing } = usePurchase();
  const { mutate: schedule, isPending: isScheduling } = useCreateSchedule();
  const { mutate: startExam, isPending: isStarting } = useStartExam();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const purchasedMockSetIds = new Set(purchases?.map(p => p.mockSetId) || []);
  const { toast } = useToast();
  const isAdmin = user?.role === "admin" || user?.role === "masterAdmin";
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [signInDialogOpen, setSignInDialogOpen] = useState(false);
  const [selectedMockSet, setSelectedMockSet] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [jsonData, setJsonData] = useState<any>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const importMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/namespaces/${namespaceId}/mock-sets/import`, data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/namespaces", namespaceId, "mock-sets"] });
      toast({ title: "Import Successful", description: data.message });
      setImportDialogOpen(false);
      setJsonData(null);
      setFileName(null);
      setJsonError(null);
    },
    onError: (error: any) => {
      toast({ title: "Import Failed", description: error.message, variant: "destructive" });
    }
  });
  
  const processFile = (file: File) => {
    if (!file.name.endsWith('.json')) {
      setJsonError("Please upload a .json file");
      return;
    }
    
    setFileName(file.name);
    setJsonError(null);
    setJsonData(null);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!parsed.title) {
          setJsonError("Missing required field: title");
          return;
        }
        if (!parsed.sections || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
          setJsonError("Missing or empty sections array");
          return;
        }
        for (const section of parsed.sections) {
          if (!section.name || !section.type) {
            setJsonError("Each section must have a name and type");
            return;
          }
          if (!section.questions || section.questions.length === 0) {
            setJsonError(`Section "${section.name}" has no questions`);
            return;
          }
        }
        setJsonData(parsed);
      } catch (err) {
        setJsonError("Invalid JSON format. Please check your file syntax.");
      }
    };
    reader.onerror = () => {
      setJsonError("Failed to read file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };
  
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };
  
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };
  
  const handleImport = () => {
    if (!jsonData) return;
    importMutation.mutate(jsonData);
  };

  const handlePurchaseClick = (mockSet: any) => {
    if (!user) {
      setSignInDialogOpen(true);
      return;
    }
    purchase(mockSet.id);
  };

  const openScheduleDialog = (mockSet: any) => {
    if (!user) {
      setSignInDialogOpen(true);
      return;
    }
    setSelectedMockSet(mockSet);
    setScheduleDate("");
    setDialogOpen(true);
  };

  const handleSchedule = () => {
    if (!selectedMockSet || !scheduleDate) return;
    schedule({ 
      mockSetId: selectedMockSet.id, 
      scheduledAt: new Date(scheduleDate)
    }, {
      onSuccess: () => {
        setDialogOpen(false);
        setScheduleDate("");
        toast({ title: "Scheduled!", description: "Go to Dashboard to start when ready." });
      }
    });
  };

  const handleStartNow = () => {
    if (!selectedMockSet) return;
    const now = new Date();
    schedule({ 
      mockSetId: selectedMockSet.id, 
      scheduledAt: now
    }, {
      onSuccess: (data) => {
        setDialogOpen(false);
        startExam(data.id);
      }
    });
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Available Mock Sets</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Choose a mock set to practice.</p>
        </div>
        {isAdmin && (
          <Button 
            onClick={() => setImportDialogOpen(true)} 
            className="gap-2"
            data-testid="button-import-json"
          >
            <Upload className="w-4 h-4" />
            Import from JSON
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {mockSets?.map((set) => (
          <Card key={set.id} className="flex flex-col h-full border-border/50 hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="flex justify-between items-start mb-2">
                 <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                    {set.price === 0 ? "Free" : `₹${set.price}`}
                 </div>
              </div>
              <CardTitle className="text-xl">{set.title}</CardTitle>
              <CardDescription className="line-clamp-2 mt-2">{set.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {set.durationMinutes} mins
                </div>
                {/* Add question count if available */}
              </div>
            </CardContent>
            <CardFooter className="pt-4 border-t bg-muted/20 flex-col gap-2">
              {isAdmin && (
                <Button 
                  variant="outline" 
                  className="w-full gap-2" 
                  asChild
                  data-testid={`button-preview-${set.id}`}
                >
                  <Link href={`/admin/mock-set/${set.id}`}>
                    <Eye className="w-4 h-4" />
                    Preview Questions
                  </Link>
                </Button>
              )}
              {set.price > 0 && !isAdmin && !purchasedMockSetIds.has(set.id) ? (
                <Button 
                  className="w-full gap-2" 
                  onClick={() => handlePurchaseClick(set)} 
                  disabled={isPurchasing}
                  data-testid={`button-unlock-${set.id}`}
                >
                  <Lock className="w-4 h-4" />
                  {isPurchasing ? "Processing..." : `Unlock for ₹${set.price}`}
                </Button>
              ) : (
                <Button 
                  className="w-full gap-2" 
                  variant="default"
                  onClick={() => openScheduleDialog(set)}
                  data-testid={`button-schedule-${set.id}`}
                >
                  <Calendar className="w-4 h-4" />
                  Schedule / Start
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Sign In Dialog */}
      <Dialog open={signInDialogOpen} onOpenChange={setSignInDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              Sign In Required
            </DialogTitle>
            <DialogDescription>
              Please sign in to purchase or take mock tests. It only takes a moment.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <Button asChild className="w-full gap-2" data-testid="button-signin-dialog">
              <a href="/api/login">
                <LogIn className="w-4 h-4" />
                Sign In to Continue
              </a>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSignInDialogOpen(false)} data-testid="button-cancel-signin">
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule or Start Exam</DialogTitle>
            <DialogDescription>
              {selectedMockSet && <>Choose when to take <strong>{selectedMockSet.title}</strong>.</>}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Button 
              onClick={handleStartNow} 
              disabled={isScheduling || isStarting}
              className="w-full gap-2"
              data-testid="button-start-now"
            >
              <Play className="w-4 h-4" />
              {isStarting ? "Starting..." : "Start Now"}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or schedule for later</span>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="date">Date & Time</Label>
              <Input
                id="date"
                type="datetime-local"
                value={scheduleDate}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setScheduleDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="bg-background text-foreground border-input [color-scheme:light] dark:[color-scheme:dark]"
                data-testid="input-schedule-datetime"
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              onClick={handleSchedule}
              disabled={!scheduleDate || isScheduling}
              variant="outline"
              data-testid="button-confirm-schedule"
            >
              {isScheduling ? "Scheduling..." : "Schedule for Later"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileJson className="w-5 h-5" />
              Import Test from JSON
            </DialogTitle>
            <DialogDescription>
              Upload a JSON file containing your test structure with sections and questions.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-json-file"
            />
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`
                border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                ${isDragging 
                  ? "border-primary bg-primary/10" 
                  : "hover:border-primary/50 hover:bg-muted/50"
                }
              `}
              data-testid="dropzone-json"
            >
              <Upload className={`w-8 h-8 mx-auto mb-2 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
              <p className="text-sm font-medium">
                {isDragging ? "Drop your file here" : "Click to select JSON file"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">or drag and drop</p>
            </div>
            
            {fileName && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <FileJson className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium truncate flex-1">{fileName}</span>
                {jsonData && <CheckCircle className="w-4 h-4 text-green-500" />}
                {jsonError && <AlertCircle className="w-4 h-4 text-red-500" />}
              </div>
            )}
            
            {jsonError && (
              <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{jsonError}</span>
              </div>
            )}
            
            {jsonData && (
              <div className="p-3 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg text-sm space-y-1">
                <p className="font-medium">{jsonData.title}</p>
                <p className="text-xs opacity-80">
                  {jsonData.sections?.length || 0} sections, {" "}
                  {jsonData.sections?.reduce((acc: number, s: any) => acc + (s.questions?.length || 0), 0) || 0} questions
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="ghost" 
              onClick={() => {
                setImportDialogOpen(false);
                setJsonData(null);
                setFileName(null);
                setJsonError(null);
              }}
              data-testid="button-cancel-import"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleImport}
              disabled={!jsonData || importMutation.isPending}
              data-testid="button-confirm-import"
            >
              {importMutation.isPending ? "Importing..." : "Import Test"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
