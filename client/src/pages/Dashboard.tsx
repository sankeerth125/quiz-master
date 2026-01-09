import { useSchedules } from "@/hooks/use-exam";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Clock, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useStartExam } from "@/hooks/use-exam";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: schedules, isLoading } = useSchedules();
  const { mutate: startExam, isPending: isStarting } = useStartExam();

  if (isLoading) return <div className="p-8">Loading dashboard...</div>;

  const upcomingSchedules = schedules?.filter(s => s.status === 'scheduled') || [];
  const completedSchedules = schedules?.filter(s => s.status === 'completed') || [];

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Welcome back, {user?.firstName || user?.email || "User"}</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Here is an overview of your learning progress.</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/">Browse Exams</Link>
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-indigo-500 to-primary text-primary-foreground border-none shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium opacity-90">Upcoming Exams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-display">{upcomingSchedules.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-muted-foreground">Completed Tests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-display text-foreground">{completedSchedules.length}</div>
          </CardContent>
        </Card>
        {/* Placeholder for average score if we had it easily accessible */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-muted-foreground">Learning Streak</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-display text-foreground">3 Days</div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Schedule */}
      <section>
        <h2 className="text-xl font-bold font-display mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" /> Upcoming Schedule
        </h2>
        <div className="space-y-4">
          {upcomingSchedules.length === 0 ? (
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Clock className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium">No upcoming exams scheduled</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/">Browse Available Tests</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            upcomingSchedules.map((schedule) => {
              const scheduledDate = new Date(schedule.scheduledAt);
              const now = new Date();
              const canStart = now >= scheduledDate && schedule.status === 'scheduled';
              const isMissed = now > new Date(scheduledDate.getTime() + (schedule.mockSet.durationMinutes * 60000));

              return (
                <Card key={schedule.id} className="overflow-hidden hover:border-primary/50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between p-6 gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg">{schedule.mockSet.title}</h3>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                          {schedule.mockSet.durationMinutes} mins
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(scheduledDate, "PPP")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {format(scheduledDate, "p")}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {canStart && !isMissed ? (
                        <Button 
                          onClick={() => startExam(schedule.id)} 
                          disabled={isStarting}
                          className="w-full md:w-auto shadow-lg shadow-primary/25"
                        >
                          {isStarting ? "Starting..." : "Start Exam Now"}
                        </Button>
                      ) : isMissed ? (
                        <Badge variant="destructive">Missed</Badge>
                      ) : (
                        <Button variant="secondary" disabled className="w-full md:w-auto">
                          Starts in {format(scheduledDate, "p")}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>

      {/* Recent History */}
      <section>
        <h2 className="text-xl font-bold font-display mb-4 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" /> Recent History
        </h2>
        <div className="space-y-3">
          {completedSchedules.map((schedule) => (
            <Card key={schedule.id} className="p-4 flex items-center justify-between">
               <div>
                  <h4 className="font-medium">{schedule.mockSet.title}</h4>
                  <p className="text-sm text-muted-foreground">Completed on {format(new Date(schedule.scheduledAt), "PPP")}</p>
               </div>
               <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                 Completed
               </Badge>
            </Card>
          ))}
          {completedSchedules.length === 0 && (
             <p className="text-muted-foreground text-sm italic">You haven't completed any exams yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
