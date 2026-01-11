import { useRoute } from "wouter";
import { useStartExam, useSubmitAnswer, useSubmitExam, useProctorAction } from "@/hooks/use-exam";
import { useEffect, useState, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Clock, MonitorX, LayoutGrid, Code, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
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
  const [sections, setSections] = useState<any[]>([]);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [currentQIndexInSection, setCurrentQIndexInSection] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [codeAnswers, setCodeAnswers] = useState<Record<number, { code: string; language: string }>>({});
  const [timeLeft, setTimeLeft] = useState(3600); // 1 hour default, should come from API
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Group questions by section
  const questionsBySection = useMemo(() => {
    if (sections.length === 0 || questions.length === 0) {
      // No sections or no questions - treat all questions as one section
      return questions.length > 0 ? [{ id: 0, name: "All Questions", questions }] : [];
    }
    
    const grouped: Record<number, any[]> = {};
    const noSectionQuestions: any[] = [];
    const sectionIds = new Set(sections.map(s => s.id));
    
    questions.forEach(q => {
      if (q.sectionId && sectionIds.has(q.sectionId)) {
        if (!grouped[q.sectionId]) grouped[q.sectionId] = [];
        grouped[q.sectionId].push(q);
      } else {
        // Question has no sectionId or sectionId doesn't match any section
        noSectionQuestions.push(q);
      }
    });
    
    // Include all sections with questions, preserving order
    const result = sections
      .map(section => ({
        ...section,
        questions: grouped[section.id] || []
      }))
      .filter(s => s.questions.length > 0);
    
    // Add orphan questions to a default bucket
    if (noSectionQuestions.length > 0) {
      result.push({ id: 0, name: "Other Questions", questions: noSectionQuestions });
    }
    
    return result;
  }, [questions, sections]);

  // Guard against invalid currentSectionIndex
  const safeCurrentSectionIndex = Math.min(
    currentSectionIndex, 
    Math.max(0, questionsBySection.length - 1)
  );
  
  const currentSection = questionsBySection[safeCurrentSectionIndex];
  const currentSectionQuestions = currentSection?.questions || [];
  
  // Guard against invalid currentQIndexInSection  
  const safeCurrentQIndexInSection = Math.min(
    currentQIndexInSection,
    Math.max(0, currentSectionQuestions.length - 1)
  );
  
  const currentQ = currentSectionQuestions[safeCurrentQIndexInSection];
  
  // Calculate global question index for display
  const globalQIndex = useMemo(() => {
    let count = 0;
    for (let i = 0; i < safeCurrentSectionIndex; i++) {
      count += questionsBySection[i]?.questions?.length || 0;
    }
    return count + safeCurrentQIndexInSection;
  }, [safeCurrentSectionIndex, safeCurrentQIndexInSection, questionsBySection]);

  // Load questions from session storage (stored by useStartExam)
  useEffect(() => {
    const storedData = sessionStorage.getItem(`exam_${attemptId}`);
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        if (parsed.questions && parsed.questions.length > 0) {
          setQuestions(parsed.questions);
          // Load sections if available
          if (parsed.sections && parsed.sections.length > 0) {
            setSections(parsed.sections);
          }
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

  // Fullscreen enforcement - with mobile fallback
  const isFullscreenSupported = document.fullscreenEnabled || 
    (document.documentElement as any).webkitRequestFullscreen ||
    (document.documentElement as any).mozRequestFullScreen;
    
  const enterFullScreen = () => {
    if (!isFullscreenSupported) {
      // Mobile browsers (especially iOS) don't support fullscreen - allow exam without it
      setIsFullScreen(true);
      return;
    }
    
    const elem = document.documentElement as any;
    const requestFS = elem.requestFullscreen || 
                      elem.webkitRequestFullscreen || 
                      elem.mozRequestFullScreen ||
                      elem.msRequestFullscreen;
    
    if (requestFS) {
      requestFS.call(elem)
        .then(() => setIsFullScreen(true))
        .catch(() => {
          // If fullscreen fails (user denied, not supported, etc.), allow exam anyway
          setIsFullScreen(true);
        });
    } else {
      // No fullscreen support - allow exam
      setIsFullScreen(true);
    }
  };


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
        <Card className="max-w-md w-full p-6 md:p-8 text-center space-y-4 md:space-y-6">
          <div className="bg-primary/10 w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center mx-auto text-primary">
            <MonitorX className="w-7 h-7 md:w-8 md:h-8" />
          </div>
          <h1 className="text-xl md:text-2xl font-bold font-display">Ready to Start?</h1>
          <p className="text-muted-foreground text-sm md:text-base">
            {isFullscreenSupported 
              ? "To ensure academic integrity, this exam will open in full-screen mode. Switching tabs will be recorded."
              : "Switching tabs during the exam will be recorded. Stay focused to avoid warnings."}
          </p>
          <Button size="lg" className="w-full" onClick={enterFullScreen} data-testid="button-start-exam">
            {isFullscreenSupported ? "Enter Full Screen & Start" : "Start Exam"}
          </Button>
        </Card>
      </div>
    );
  }

  if (!currentQ) return <div className="p-8 text-center">Loading Exam...</div>;

  // Navigation helpers
  const goToNextQuestion = () => {
    if (safeCurrentQIndexInSection < currentSectionQuestions.length - 1) {
      setCurrentQIndexInSection(safeCurrentQIndexInSection + 1);
    } else if (safeCurrentSectionIndex < questionsBySection.length - 1) {
      setCurrentSectionIndex(safeCurrentSectionIndex + 1);
      setCurrentQIndexInSection(0);
    }
  };

  const goToPrevQuestion = () => {
    if (safeCurrentQIndexInSection > 0) {
      setCurrentQIndexInSection(safeCurrentQIndexInSection - 1);
    } else if (safeCurrentSectionIndex > 0) {
      const prevSectionIndex = safeCurrentSectionIndex - 1;
      setCurrentSectionIndex(prevSectionIndex);
      setCurrentQIndexInSection(questionsBySection[prevSectionIndex]?.questions?.length - 1 || 0);
    }
  };

  const isFirstQuestion = safeCurrentSectionIndex === 0 && safeCurrentQIndexInSection === 0;
  const isLastQuestion = safeCurrentSectionIndex === questionsBySection.length - 1 && 
                         safeCurrentQIndexInSection === currentSectionQuestions.length - 1;

  // Count answered questions in each section
  const getSectionStats = (sectionQuestions: any[]) => {
    const answered = sectionQuestions.filter(q => 
      q.type === "CODING" ? !!codeAnswers[q.id]?.code : !!answers[q.id]
    ).length;
    return { answered, total: sectionQuestions.length };
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Sticky Header - Always visible */}
      <header className="sticky top-0 z-50 h-12 md:h-14 border-b flex items-center justify-between px-3 md:px-6 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 gap-2">
        <div className="flex items-center gap-2">
          <div className="text-xs md:text-sm text-muted-foreground font-medium">
            Q {globalQIndex + 1}/{questions.length}
          </div>
        </div>
        <div className="flex items-center gap-3 md:gap-6">
          <div className={`flex items-center gap-1.5 font-mono font-bold text-lg md:text-xl ${timeLeft < 300 ? 'text-red-500 animate-pulse' : 'text-primary'}`}>
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
          <Button variant="destructive" size="sm" className="h-8 text-xs px-3" onClick={() => submitExam(attemptId)} data-testid="button-submit-exam">
            Submit
          </Button>
        </div>
      </header>

      {/* Section Tabs - Sticky on mobile */}
      {questionsBySection.length > 1 && (
        <div className="sticky top-12 md:top-14 z-40 border-b bg-background/95 backdrop-blur">
          <ScrollArea className="w-full">
            <div className="flex items-center px-2 md:px-4 py-1.5 gap-1.5">
              {questionsBySection.map((section, idx) => {
                const stats = getSectionStats(section.questions);
                const isActive = safeCurrentSectionIndex === idx;
                return (
                  <button
                    key={section.id}
                    onClick={() => {
                      setCurrentSectionIndex(idx);
                      setCurrentQIndexInSection(0);
                    }}
                    data-testid={`tab-section-${idx}`}
                    className={`
                      flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-medium whitespace-nowrap transition-all
                      ${isActive 
                        ? "bg-primary text-primary-foreground shadow-sm" 
                        : "bg-muted/50 hover:bg-muted text-muted-foreground"
                      }
                    `}
                  >
                    <span className="truncate max-w-[80px] md:max-w-none">{section.name}</span>
                    <span className={`text-[10px] md:text-xs px-1.5 py-0.5 rounded-full font-bold ${
                      isActive ? "bg-primary-foreground/20" : "bg-background"
                    }`}>
                      {stats.answered}/{stats.total}
                    </span>
                  </button>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden pb-20 lg:pb-0">
        {/* Main Question Area */}
        <main className="flex-1 p-3 md:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-4 md:space-y-6">
             {/* Question Type Badge */}
             <div className="flex items-center justify-between">
                <span className="bg-secondary px-2.5 py-1 rounded-full text-[10px] md:text-xs font-semibold uppercase tracking-wider">
                  {currentQ.type} {currentQ.marks ? `• ${currentQ.marks}m` : ""}
                </span>
                <span className="text-xs text-muted-foreground md:hidden">
                  {currentSection?.name}
                </span>
             </div>

             {/* Question Text */}
             <div className="text-base md:text-xl font-medium leading-relaxed whitespace-pre-wrap">
               {currentQ.questionText}
             </div>

             {/* Answer Options */}
             <div className="pt-1 md:pt-4">
               {currentQ.type === "MCQ" ? (
                 <RadioGroup value={answers[currentQ.id] || ""} onValueChange={handleAnswer} className="grid grid-cols-1 gap-2 md:gap-3">
                   {currentQ.options.map((opt: string, idx: number) => (
                     <label 
                       key={idx} 
                       htmlFor={`opt-${idx}`}
                       className={`flex items-start gap-3 border p-3 md:p-4 rounded-xl transition-all cursor-pointer active:scale-[0.99] ${
                         answers[currentQ.id] === opt 
                           ? "border-primary bg-primary/5 ring-2 ring-primary shadow-sm" 
                           : "hover:bg-muted/50 active:bg-muted"
                       }`}
                     >
                       <div className="flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-lg bg-muted text-xs md:text-sm font-bold shrink-0 mt-0.5">
                         {String.fromCharCode(65 + idx)}
                       </div>
                       <span className="flex-1 text-sm md:text-base leading-relaxed pt-1">{opt}</span>
                       <RadioGroupItem value={opt} id={`opt-${idx}`} data-testid={`radio-option-${idx}`} className="mt-1.5" />
                     </label>
                   ))}
                 </RadioGroup>
               ) : currentQ.type === "CODING" ? (
                 <div className="space-y-3">
                   <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground">
                     <Code className="w-4 h-4" />
                     Write your solution and run tests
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
                       handleAnswer(JSON.stringify({ code, language }));
                     }}
                   />
                 </div>
               ) : (
                 <div className="space-y-3">
                   <Label className="text-sm font-medium">Enter your numerical answer:</Label>
                   <Input 
                     type="number" 
                     inputMode="decimal"
                     placeholder="Type answer here..." 
                     value={answers[currentQ.id] || ""} 
                     onChange={(e) => handleAnswer(e.target.value)}
                     className="text-lg h-14 max-w-[200px] font-mono"
                     data-testid="input-nat-answer"
                   />
                 </div>
               )}
             </div>

             {/* Mobile Question Palette - Compact Grid */}
             <div className="lg:hidden pt-4 border-t">
               <div className="flex items-center justify-between mb-2">
                 <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                   <LayoutGrid className="w-3.5 h-3.5" /> Jump to question
                 </span>
                 <span className="text-[10px] text-muted-foreground">
                   <span className="inline-block w-2 h-2 rounded-full bg-primary mr-1" /> = answered
                 </span>
               </div>
               <ScrollArea className="w-full pb-2">
                 <div className="flex gap-1.5">
                   {currentSectionQuestions.map((q: any, idx: number) => {
                     const isAnswered = q.type === "CODING" ? !!codeAnswers[q.id]?.code : !!answers[q.id];
                     const isCurrent = safeCurrentQIndexInSection === idx;
                     const isCoding = q.type === "CODING";
                     return (
                       <button
                         key={q.id}
                         onClick={() => setCurrentQIndexInSection(idx)}
                         data-testid={`button-question-mobile-${idx}`}
                         className={`
                           w-9 h-9 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs transition-all
                           ${isCurrent ? "ring-2 ring-primary scale-105" : ""}
                           ${isAnswered 
                              ? "bg-primary text-primary-foreground" 
                              : isCoding
                                ? "bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700 border text-green-700 dark:text-green-400"
                                : "bg-muted/50 border text-muted-foreground"
                           }
                         `}
                       >
                         {isCoding ? <Code className="w-3.5 h-3.5" /> : idx + 1}
                       </button>
                     );
                   })}
                 </div>
                 <ScrollBar orientation="horizontal" />
               </ScrollArea>
             </div>

             {/* Desktop Navigation Buttons */}
             <div className="hidden lg:flex justify-between pt-8">
               <Button 
                 variant="outline" 
                 onClick={goToPrevQuestion}
                 disabled={isFirstQuestion}
                 data-testid="button-prev-question"
               >
                 <ChevronLeft className="w-4 h-4 mr-1" /> Previous
               </Button>
               <Button 
                 onClick={goToNextQuestion}
                 disabled={isLastQuestion}
                 data-testid="button-next-question"
               >
                 Next <ChevronRight className="w-4 h-4 ml-1" />
               </Button>
             </div>
          </div>
        </main>

        {/* Sidebar / Question Palette */}
        <aside className="w-80 border-l bg-muted/10 p-6 overflow-y-auto hidden lg:block">
           <div className="flex items-center gap-2 mb-4 font-bold text-lg">
             <LayoutGrid className="w-5 h-5" /> {currentSection?.name || "Question Palette"}
           </div>
           
           <div className="grid grid-cols-4 gap-3">
             {currentSectionQuestions.map((q: any, idx: number) => {
               const isAnswered = q.type === "CODING" ? !!codeAnswers[q.id]?.code : !!answers[q.id];
               const isCurrent = safeCurrentQIndexInSection === idx;
               const isCoding = q.type === "CODING";
               return (
                 <button
                   key={q.id}
                   onClick={() => setCurrentQIndexInSection(idx)}
                   data-testid={`button-question-${idx}`}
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

           {/* Section navigation in sidebar */}
           {questionsBySection.length > 1 && (
             <div className="mt-6 pt-6 border-t">
               <div className="text-sm font-medium mb-3 text-muted-foreground">Jump to Section</div>
               <div className="space-y-2">
                 {questionsBySection.map((section, idx) => {
                   const stats = getSectionStats(section.questions);
                   return (
                     <button
                       key={section.id}
                       onClick={() => {
                         setCurrentSectionIndex(idx);
                         setCurrentQIndexInSection(0);
                       }}
                       data-testid={`sidebar-section-${idx}`}
                       className={`
                         w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all text-left
                         ${safeCurrentSectionIndex === idx 
                           ? "bg-primary/10 text-primary font-medium" 
                           : "hover:bg-muted"
                         }
                       `}
                     >
                       <span className="truncate">{section.name}</span>
                       <span className="text-xs text-muted-foreground">{stats.answered}/{stats.total}</span>
                     </button>
                   );
                 })}
               </div>
             </div>
           )}
        </aside>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur border-t safe-area-inset-bottom">
        <div className="flex items-center justify-between px-3 py-2 gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="flex-1 h-11"
            onClick={goToPrevQuestion}
            disabled={isFirstQuestion}
            data-testid="button-prev-question-mobile"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Prev
          </Button>
          
          <div className="flex flex-col items-center justify-center px-2">
            <span className="text-xs text-muted-foreground">Question</span>
            <span className="text-sm font-bold">{safeCurrentQIndexInSection + 1}/{currentSectionQuestions.length}</span>
          </div>
          
          <Button 
            size="sm"
            className="flex-1 h-11"
            onClick={goToNextQuestion}
            disabled={isLastQuestion}
            data-testid="button-next-question-mobile"
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Proctor Warning Modal */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className="border-red-500/20 max-w-sm mx-4">
          <DialogHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-2">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <DialogTitle className="text-red-600 text-center">Warning!</DialogTitle>
            <DialogDescription className="text-center">
              Tab switching is not allowed during the exam.
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{warningCount}/3</div>
                <div className="text-xs text-muted-foreground">warnings received</div>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <Button variant="destructive" className="w-full sm:w-auto" onClick={() => setShowWarning(false)}>
              I Understand
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
