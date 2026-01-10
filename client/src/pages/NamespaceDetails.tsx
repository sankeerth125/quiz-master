import { useRoute, Link, useLocation } from "wouter";
import { useMockSets } from "@/hooks/use-mock-sets";
import { useCreateSchedule, useStartExam } from "@/hooks/use-exam";
import { usePurchaseMockSet as usePurchase, usePurchases } from "@/hooks/use-payments";
import { useAuth } from "@/hooks/use-auth";
import { Clock, Calendar, Lock, Eye, Play, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, ChangeEvent } from "react";
import { useToast } from "@/hooks/use-toast";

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
  
  const purchasedMockSetIds = new Set(purchases?.map(p => p.mockSetId) || []);
  const { toast } = useToast();
  const isAdmin = user?.role === "admin" || user?.role === "masterAdmin";
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [signInDialogOpen, setSignInDialogOpen] = useState(false);
  const [selectedMockSet, setSelectedMockSet] = useState<any>(null);
  const [scheduleDate, setScheduleDate] = useState("");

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
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold">Available Mock Sets</h1>
        <p className="text-muted-foreground mt-1 text-sm md:text-base">Choose a mock set to practice.</p>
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
    </div>
  );
}
