import { useRoute, Link } from "wouter";
import { useMockSets, usePurchaseMockSet } from "@/hooks/use-mock-sets"; // Correct hook
import { useCreateSchedule } from "@/hooks/use-exam";
import { usePurchaseMockSet as usePurchase } from "@/hooks/use-payments";
import { useAuth } from "@/hooks/use-auth";
import { Clock, DollarSign, Calendar, Lock, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function NamespaceDetails() {
  const [, params] = useRoute("/namespace/:id");
  const namespaceId = parseInt(params?.id || "0");
  const { data: mockSets, isLoading } = useMockSets(namespaceId);
  const { mutate: purchase, isPending: isPurchasing } = usePurchase();
  const { mutate: schedule, isPending: isScheduling } = useCreateSchedule();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  
  const [selectedSet, setSelectedSet] = useState<number | null>(null);
  const [scheduleDate, setScheduleDate] = useState("");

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
                    {set.price === 0 ? "Free" : `$${set.price}`}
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
              {set.price > 0 && !isAdmin ? (
                <Button 
                  className="w-full gap-2" 
                  onClick={() => purchase(set.id)} 
                  disabled={isPurchasing}
                >
                  <Lock className="w-4 h-4" />
                  {isPurchasing ? "Processing..." : `Unlock for $${set.price}`}
                </Button>
              ) : (
                <Dialog>
                  <DialogTrigger asChild>
                     <Button className="w-full gap-2" variant="default">
                       <Calendar className="w-4 h-4" />
                       Schedule Now
                     </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Schedule Exam</DialogTitle>
                      <DialogDescription>
                        Choose a time to take <strong>{set.title}</strong>.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="date">Date & Time</Label>
                        <Input
                          id="date"
                          type="datetime-local"
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          min={new Date().toISOString().slice(0, 16)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button 
                        onClick={() => schedule({ 
                          mockSetId: set.id, 
                          scheduledAt: new Date(scheduleDate).toISOString() 
                        })}
                        disabled={!scheduleDate || isScheduling}
                      >
                        {isScheduling ? "Scheduling..." : "Confirm Schedule"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
