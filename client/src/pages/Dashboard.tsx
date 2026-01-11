import { useSchedules, useResults, useCancelSchedule } from "@/hooks/use-exam";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Clock, Calendar, CheckCircle2, Trophy, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useStartExam } from "@/hooks/use-exam";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: schedules, isLoading } = useSchedules();
  const { data: results, isLoading: isLoadingResults } = useResults();
  const { mutate: startExam, isPending: isStarting } = useStartExam();
  const { mutate: cancelSchedule, isPending: isCancelling } = useCancelSchedule();

  if (isLoading) return <div className="p-8">Loading dashboard...</div>;

  const upcomingSchedules = schedules?.filter(s => s.status === 'scheduled') || [];
  const completedCount = results?.length || 0;
  const averageScore = results && results.length > 0
    ? Math.round(results.reduce((sum, r) => sum + (r.score / r.totalQuestions) * 100, 0) / results.length)
    : 0;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Welcome back, {user?.firstName || "User"}</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Here is an overview of your learning progress.</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/">Browse Exams</Link>
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-6">
        <Card className="bg-gradient-to-br from-indigo-500 to-primary text-primary-foreground border-none shadow-lg">
          <CardHeader className="pb-1 md:pb-2 px-3 md:px-6 pt-3 md:pt-6">
            <CardTitle className="text-xs md:text-lg font-medium opacity-90">Upcoming</CardTitle>
          </CardHeader>
          <CardContent className="px-3 md:px-6 pb-3 md:pb-6">
            <div className="text-2xl md:text-4xl font-bold font-display">{upcomingSchedules.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 md:pb-2 px-3 md:px-6 pt-3 md:pt-6">
            <CardTitle className="text-xs md:text-lg font-medium text-muted-foreground">Completed</CardTitle>
          </CardHeader>
          <CardContent className="px-3 md:px-6 pb-3 md:pb-6">
            <div className="text-2xl md:text-4xl font-bold font-display text-foreground">{completedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 md:pb-2 px-3 md:px-6 pt-3 md:pt-6">
            <CardTitle className="text-xs md:text-lg font-medium text-muted-foreground">Avg Score</CardTitle>
          </CardHeader>
          <CardContent className="px-3 md:px-6 pb-3 md:pb-6">
            <div className="text-2xl md:text-4xl font-bold font-display text-foreground">{averageScore}%</div>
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
                <Button variant="ghost" asChild className="mt-2">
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
                          Starts at {format(scheduledDate, "p")}
                        </Button>
                      )}
                      {!isMissed && !canStart && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-destructive"
                              data-testid={`button-cancel-schedule-${schedule.id}`}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Cancel Exam?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to cancel this scheduled exam? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Keep It</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => cancelSchedule(schedule.id)}
                                disabled={isCancelling}
                              >
                                {isCancelling ? "Cancelling..." : "Yes, Cancel"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>

      {/* Results Section */}
      <section>
        <h2 className="text-xl font-bold font-display mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-600" /> Your Results
        </h2>
        <div className="space-y-3">
          {isLoadingResults ? (
            <p className="text-muted-foreground">Loading results...</p>
          ) : results && results.length > 0 ? (
            results.map((result) => {
              const percentage = Math.round((result.score / result.totalQuestions) * 100);
              return (
                <Card key={result.scheduleId} className="p-4" data-testid={`card-result-${result.scheduleId}`}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h4 className="font-medium">{result.mockSetTitle}</h4>
                      <p className="text-sm text-muted-foreground">
                        Completed on {format(new Date(result.completedAt), "PPP")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-lg font-bold text-foreground">
                          {result.score}/{result.totalQuestions}
                        </div>
                        <div className="text-xs text-muted-foreground">Score</div>
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={percentage >= 70 
                          ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400"
                          : percentage >= 40
                          ? "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400"
                          : "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400"
                        }
                      >
                        {percentage}%
                      </Badge>
                      {result.attemptId && (
                        <Button variant="outline" size="sm" asChild data-testid={`button-review-${result.attemptId}`}>
                          <Link href={`/exam/${result.attemptId}/review`}>
                            <Eye className="w-4 h-4 mr-1" />
                            Review
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Trophy className="w-12 h-12 text-muted-foreground mb-3 opacity-50" />
                <p className="text-muted-foreground font-medium">No completed exams yet</p>
                <p className="text-sm text-muted-foreground mt-1">Your results will appear here after completing a test</p>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
