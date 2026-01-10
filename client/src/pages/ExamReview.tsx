import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, X, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface ReviewQuestion {
  id: number;
  questionText: string;
  type: "MCQ" | "NAT";
  options: string[] | null;
  marks: number;
  correctAnswer: string;
  userAnswer: string | null;
  isCorrect: boolean;
}

interface ReviewData {
  attemptId: number;
  mockSetTitle: string;
  score: number;
  totalQuestions: number;
  questions: ReviewQuestion[];
}

export default function ExamReview() {
  const [, params] = useRoute("/exam/:attemptId/review");
  const attemptId = params?.attemptId;

  const { data: review, isLoading, error } = useQuery<ReviewData>({
    queryKey: ["/api/exam", attemptId, "review"],
    queryFn: async () => {
      const res = await fetch(`/api/exam/${attemptId}/review`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load review");
      return res.json();
    },
    enabled: !!attemptId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading review...</div>
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="text-destructive">Failed to load exam review</div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  const correctCount = review.questions.filter(q => q.isCorrect).length;
  const totalMarks = review.questions.reduce((sum, q) => sum + q.marks, 0);

  return (
    <div className="space-y-6 md:space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild data-testid="button-back">
          <Link href="/dashboard">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-display font-bold">{review.mockSetTitle}</h1>
          <p className="text-muted-foreground text-sm md:text-base">Exam Review & Analysis</p>
        </div>
      </div>

      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="py-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold text-primary">{review.score}</div>
              <div className="text-sm text-muted-foreground">Score</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600">{correctCount}</div>
              <div className="text-sm text-muted-foreground">Correct</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-red-600">{review.totalQuestions - correctCount}</div>
              <div className="text-sm text-muted-foreground">Incorrect</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {review.questions.map((q, index) => (
          <Card 
            key={q.id} 
            className={`border-2 ${
              q.isCorrect 
                ? "border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-900/10" 
                : q.userAnswer 
                  ? "border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-900/10"
                  : "border-yellow-200 dark:border-yellow-900 bg-yellow-50/50 dark:bg-yellow-900/10"
            }`}
            data-testid={`card-question-${q.id}`}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-4">
                <CardTitle className="text-base font-medium flex items-start gap-3">
                  <span className="text-muted-foreground font-normal">Q{index + 1}.</span>
                  <span>{q.questionText}</span>
                </CardTitle>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-xs">
                    {q.marks} {q.marks === 1 ? "mark" : "marks"}
                  </Badge>
                  {q.isCorrect ? (
                    <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  ) : q.userAnswer ? (
                    <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                      <X className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-yellow-500 flex items-center justify-center">
                      <HelpCircle className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {q.type === "MCQ" && q.options ? (
                <div className="space-y-2">
                  {(q.options as string[]).map((option, optIdx) => {
                    const isCorrectOption = option === q.correctAnswer;
                    const isUserChoice = option === q.userAnswer;
                    return (
                      <div
                        key={optIdx}
                        className={`p-3 rounded-lg border-2 flex items-center gap-3 ${
                          isCorrectOption
                            ? "border-green-500 bg-green-100 dark:bg-green-900/30"
                            : isUserChoice && !isCorrectOption
                              ? "border-red-500 bg-red-100 dark:bg-red-900/30"
                              : "border-border bg-background"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isCorrectOption
                            ? "border-green-500 bg-green-500"
                            : isUserChoice
                              ? "border-red-500 bg-red-500"
                              : "border-muted-foreground"
                        }`}>
                          {(isCorrectOption || isUserChoice) && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span className={isCorrectOption ? "font-medium" : ""}>{option}</span>
                        {isCorrectOption && (
                          <Badge className="ml-auto bg-green-500 text-white">Correct</Badge>
                        )}
                        {isUserChoice && !isCorrectOption && (
                          <Badge className="ml-auto bg-red-500 text-white">Your Answer</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Your Answer:</span>
                    <Badge variant={q.isCorrect ? "default" : "destructive"}>
                      {q.userAnswer || "Not Answered"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Correct Answer:</span>
                    <Badge variant="outline" className="border-green-500 text-green-700 dark:text-green-400">
                      {q.correctAnswer}
                    </Badge>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-center pb-8">
        <Button asChild data-testid="button-back-dashboard">
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
