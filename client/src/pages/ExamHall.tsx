import { useRoute } from "wouter";
import { useStartExam, useSubmitAnswer, useSubmitExam, useProctorAction } from "@/hooks/use-exam";
import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Clock, MonitorX, LayoutGrid, Code } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import CodeEditor from "@/components/CodeEditor";

// Fetch exam state (questions, remaining time, etc.)
// In a real app, useStartExam returns this, but on refresh we need to refetch
// We'll assume the /api/exam/start endpoint can be GET or returns existing attempt
// For MVP, we pass data via state or refetch attempt details if needed. 
// Let's create a minimal local state manager for the exam session.

export default function ExamHall() {
  const [, params] = useRoute("/exam/:attemptId");
  const attemptId = parseInt(params?.attemptId || "0");
  
  // Hooks
  const { mutate: submitAnswer } = useSubmitAnswer();
  const { mutate: submitExam } = useSubmitExam();
  const { mutate: reportProctor } = useProctorAction();

  // State
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [codeAnswers, setCodeAnswers] = useState<Record<number, { code: string; language: string }>>({});
  const [timeLeft, setTimeLeft] = useState(3600); // 1 hour default, should come from API
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Load questions from session storage (stored by useStartExam)
  useEffect(() => {
    const storedData = sessionStorage.getItem(`exam_${attemptId}`);
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        if (parsed.questions && parsed.questions.length > 0) {
          setQuestions(parsed.questions);
          const durationMins = parsed.durationMinutes || 45;
          if (parsed.startedAt) {
            const startTime = new Date(parsed.startedAt).getTime();
            const now = Date.now();
            const elapsed = Math.floor((now - startTime) / 1000);
            const duration = durationMins * 60;
            setTimeLeft(Math.max(0, duration - elapsed));
          } else {
            setTimeLeft(durationMins * 60);
          }
        }
      } catch (e) {
        console.error("Failed to parse exam data:", e);
      }
    }
  }, [attemptId]);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitExam(attemptId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [attemptId, submitExam]);

  // Proctoring
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportProctor({ attemptId, action: "tab_switch" }, {
          onSuccess: (data) => {
            setWarningCount(data.warningCount);
            setShowWarning(true);
            if (data.autoSubmitted) {
              submitExam(attemptId);
            }
          }
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [attemptId, reportProctor, submitExam]);

  // Fullscreen enforcement
  const enterFullScreen = () => {
    document.documentElement.requestFullscreen().then(() => setIsFullScreen(true)).catch(console.error);
  };


  const currentQ = questions[currentQIndex];

  // Show loading if no questions yet
  if (questions.length === 0 && !isFullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-6">
          <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto text-primary">
            <Clock className="w-8 h-8 animate-spin" />
          </div>
          <h1 className="text-2xl font-bold font-display">Loading Exam...</h1>
          <p className="text-muted-foreground">
            Please wait while we load your exam questions.
          </p>
        </Card>
      </div>
    );
  }

  const handleAnswer = (val: string) => {
    if (!currentQ) return;
    setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    submitAnswer({ attemptId, questionId: currentQ.id, answer: val });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!isFullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-6">
          <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto text-primary">
            <MonitorX className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-display">Exam Security Check</h1>
          <p className="text-muted-foreground">
            To ensure academic integrity, this exam must be taken in full-screen mode. 
            Switching tabs or exiting full-screen will be recorded and may lead to disqualification.
          </p>
          <Button size="lg" className="w-full" onClick={enterFullScreen}>
            Enter Full Screen & Start
          </Button>
        </Card>
      </div>
    );
  }

  if (!currentQ) return <div className="p-8 text-center">Loading Exam...</div>;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-14 md:h-16 border-b flex items-center justify-between px-3 md:px-6 bg-card gap-2">
        <div className="font-display font-bold text-base md:text-xl truncate">Quiz Exam</div>
        <div className="flex items-center gap-2 md:gap-6">
          <div className={`flex items-center gap-1 md:gap-2 font-mono font-bold text-base md:text-xl ${timeLeft < 300 ? 'text-red-500 animate-pulse' : 'text-primary'}`}>
            <Clock className="w-4 h-4 md:w-5 md:h-5" />
            {formatTime(timeLeft)}
          </div>
          <Button variant="destructive" size="sm" className="text-xs md:text-sm" onClick={() => submitExam(attemptId)}>Submit</Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Main Question Area */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-6 md:space-y-8">
             <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-sm font-medium text-muted-foreground">Question {currentQIndex + 1} of {questions.length}</div>
                <div className="bg-secondary px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
                  {currentQ.type} • +4 / -1
                </div>
             </div>

             <div className="text-lg md:text-2xl font-medium leading-relaxed">
               {currentQ.questionText}
             </div>

             <div className="pt-2 md:pt-4">
               {currentQ.type === "MCQ" ? (
                 <RadioGroup value={answers[currentQ.id] || ""} onValueChange={handleAnswer} className="grid grid-cols-1 gap-3 md:gap-4">
                   {currentQ.options.map((opt: string, idx: number) => (
                     <div key={idx} className={`flex items-center space-x-3 border p-3 md:p-4 rounded-xl transition-all ${
                       answers[currentQ.id] === opt ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50"
                     }`}>
                       <RadioGroupItem value={opt} id={`opt-${idx}`} />
                       <Label htmlFor={`opt-${idx}`} className="flex-1 cursor-pointer font-medium text-sm md:text-base">{opt}</Label>
                       <div className="text-xs font-bold text-muted-foreground bg-muted w-6 h-6 flex items-center justify-center rounded">
                         {String.fromCharCode(65 + idx)}
                       </div>
                     </div>
                   ))}
                 </RadioGroup>
               ) : currentQ.type === "CODING" ? (
                 <div className="space-y-4">
                   <div className="flex items-center gap-2 text-sm text-muted-foreground">
                     <Code className="w-4 h-4" />
                     Write your solution below and run tests to verify
                   </div>
                   <CodeEditor
                     questionId={currentQ.id}
                     allowedLanguages={currentQ.allowedLanguages || ["python", "java", "c", "cpp", "javascript"]}
                     testCases={currentQ.testCases || []}
                     codeTemplate={currentQ.codeTemplate}
                     initialCode={codeAnswers[currentQ.id]?.code}
                     initialLanguage={codeAnswers[currentQ.id]?.language}
                     onCodeChange={(code, language) => {
                       setCodeAnswers(prev => ({ ...prev, [currentQ.id]: { code, language } }));
                       // Save code answer as JSON string
                       handleAnswer(JSON.stringify({ code, language }));
                     }}
                   />
                 </div>
               ) : (
                 <div className="space-y-4">
                   <Label>Your Answer:</Label>
                   <Input 
                     type="number" 
                     placeholder="Enter numerical value..." 
                     value={answers[currentQ.id] || ""} 
                     onChange={(e) => handleAnswer(e.target.value)}
                     className="text-base md:text-lg p-4 md:p-6 max-w-xs"
                   />
                 </div>
               )}
             </div>

             {/* Mobile Question Palette */}
             <div className="lg:hidden pt-4 border-t">
               <div className="flex items-center gap-2 mb-3 font-bold text-sm">
                 <LayoutGrid className="w-4 h-4" /> Questions
               </div>
               <div className="flex flex-wrap gap-2">
                 {questions.map((q, idx) => {
                   const isAnswered = q.type === "CODING" ? !!codeAnswers[q.id]?.code : !!answers[q.id];
                   const isCurrent = currentQIndex === idx;
                   const isCoding = q.type === "CODING";
                   return (
                     <button
                       key={q.id}
                       onClick={() => setCurrentQIndex(idx)}
                       className={`
                         w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs transition-all
                         ${isCurrent ? "ring-2 ring-primary ring-offset-1" : ""}
                         ${isAnswered 
                            ? "bg-primary text-primary-foreground" 
                            : isCoding
                              ? "bg-green-100 dark:bg-green-900/30 border-green-200 border text-green-700 dark:text-green-400"
                              : "bg-white dark:bg-muted border text-muted-foreground"
                         }
                       `}
                     >
                       {isCoding ? <Code className="w-3 h-3" /> : idx + 1}
                     </button>
                   );
                 })}
               </div>
             </div>

             <div className="flex justify-between pt-6 md:pt-12">
               <Button 
                 variant="outline" 
                 size="sm"
                 onClick={() => setCurrentQIndex(prev => Math.max(0, prev - 1))}
                 disabled={currentQIndex === 0}
               >
                 Previous
               </Button>
               <Button 
                 size="sm"
                 onClick={() => setCurrentQIndex(prev => Math.min(questions.length - 1, prev + 1))}
                 disabled={currentQIndex === questions.length - 1}
               >
                 Next
               </Button>
             </div>
          </div>
        </main>

        {/* Sidebar / Question Palette */}
        <aside className="w-80 border-l bg-muted/10 p-6 overflow-y-auto hidden lg:block">
           <div className="flex items-center gap-2 mb-6 font-bold text-lg">
             <LayoutGrid className="w-5 h-5" /> Question Palette
           </div>
           
           <div className="grid grid-cols-4 gap-3">
             {questions.map((q, idx) => {
               const isAnswered = q.type === "CODING" ? !!codeAnswers[q.id]?.code : !!answers[q.id];
               const isCurrent = currentQIndex === idx;
               const isCoding = q.type === "CODING";
               return (
                 <button
                   key={q.id}
                   onClick={() => setCurrentQIndex(idx)}
                   className={`
                     aspect-square rounded-lg flex items-center justify-center font-bold text-sm transition-all
                     ${isCurrent ? "ring-2 ring-primary ring-offset-2" : ""}
                     ${isAnswered 
                        ? "bg-primary text-primary-foreground shadow-sm" 
                        : isCoding
                          ? "bg-green-100 dark:bg-green-900/30 border-green-200 border text-green-700 dark:text-green-400 hover:bg-green-200"
                          : "bg-white border text-muted-foreground hover:bg-muted"
                     }
                   `}
                 >
                   {isCoding ? <Code className="w-4 h-4" /> : idx + 1}
                 </button>
               );
             })}
           </div>

           <div className="mt-8 space-y-3">
             <div className="flex items-center gap-2 text-sm text-muted-foreground">
               <div className="w-3 h-3 rounded-full bg-primary" /> Answered
             </div>
             <div className="flex items-center gap-2 text-sm text-muted-foreground">
               <div className="w-3 h-3 rounded-full bg-white border" /> Not Answered
             </div>
             <div className="flex items-center gap-2 text-sm text-muted-foreground">
               <div className="w-3 h-3 rounded-full bg-green-100 border-green-200 border" /> Coding Question
             </div>
           </div>
        </aside>
      </div>

      {/* Proctor Warning Modal */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className="border-red-500/20">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" /> Warning Issued
            </DialogTitle>
            <DialogDescription>
              Tab switching is not allowed. This incident has been recorded.
              <div className="mt-2 font-bold text-foreground">
                Warning {warningCount} of 3
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="destructive" onClick={() => setShowWarning(false)}>I Understand</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
