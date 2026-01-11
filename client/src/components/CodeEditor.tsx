import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Play, Loader2, Check, X, ChevronDown, Terminal } from "lucide-react";
import { useRunCode, useRunTestCases, type SupportedLanguage } from "@/hooks/use-code-execution";

interface CodeEditorProps {
  questionId: number;
  allowedLanguages: string[];
  testCases: { input: string; expectedOutput: string }[];
  codeTemplate?: { [key: string]: string };
  onCodeChange?: (code: string, language: string) => void;
  initialCode?: string;
  initialLanguage?: string;
}

export default function CodeEditor({
  questionId,
  allowedLanguages,
  testCases,
  codeTemplate,
  onCodeChange,
  initialCode,
  initialLanguage
}: CodeEditorProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(
    (initialLanguage as SupportedLanguage) || (allowedLanguages[0] as SupportedLanguage) || "python"
  );
  const [code, setCode] = useState(
    initialCode || codeTemplate?.[language] || ""
  );
  const [output, setOutput] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [showOutput, setShowOutput] = useState(true);

  const { mutate: runCode, isPending: isRunning } = useRunCode();
  const { mutate: runTestCases, isPending: isTesting } = useRunTestCases();

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    const newCode = codeTemplate?.[newLang] || "";
    setCode(newCode);
    onCodeChange?.(newCode, newLang);
  };

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    onCodeChange?.(newCode, language);
  };

  const handleRun = () => {
    runCode({ language, code, input: customInput }, {
      onSuccess: (result) => {
        setOutput(result.error ? `Error: ${result.error}` : result.output);
        setTestResults([]);
        setShowOutput(true);
      },
      onError: (err) => {
        setOutput(`Execution failed: ${err.message}`);
        setShowOutput(true);
      }
    });
  };

  const handleRunTests = () => {
    runTestCases({ language, code, testCases }, {
      onSuccess: (result) => {
        setTestResults(result.results);
        setOutput(`Passed ${result.passed}/${result.total} test cases`);
        setShowOutput(true);
      },
      onError: (err) => {
        setOutput(`Test execution failed: ${err.message}`);
        setShowOutput(true);
      }
    });
  };

  const languageLabels: Record<string, string> = {
    java: "Java",
    python: "Python",
    c: "C",
    cpp: "C++",
    javascript: "JS"
  };

  return (
    <div className="space-y-3">
      {/* Controls - Mobile optimized */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex items-center gap-2 flex-1">
          <Select value={language} onValueChange={(v) => handleLanguageChange(v as SupportedLanguage)}>
            <SelectTrigger className="w-[100px] sm:w-[140px] h-10" data-testid="select-language">
              <SelectValue placeholder="Lang" />
            </SelectTrigger>
            <SelectContent>
              {allowedLanguages.map(lang => (
                <SelectItem key={lang} value={lang}>{languageLabels[lang] || lang}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            variant="ghost" 
            size="sm"
            className="text-xs h-10"
            onClick={() => setShowCustomInput(!showCustomInput)}
          >
            <Terminal className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Custom </span>Input
          </Button>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="flex-1 sm:flex-none h-10"
            onClick={handleRun} 
            disabled={isRunning || !code}
            data-testid="button-run-code"
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
            Run
          </Button>
          {testCases.length > 0 && (
            <Button 
              size="sm"
              className="flex-1 sm:flex-none h-10"
              onClick={handleRunTests} 
              disabled={isTesting || !code}
              data-testid="button-run-tests"
            >
              {isTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 mr-1" />}
              Tests ({testCases.length})
            </Button>
          )}
        </div>
      </div>

      {/* Custom Input - Collapsible */}
      {showCustomInput && (
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Custom Input (stdin)</label>
          <Textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Enter input for your program..."
            className="font-mono text-sm h-16 resize-none"
            data-testid="textarea-custom-input"
          />
        </div>
      )}

      {/* Code Editor */}
      <Textarea
        value={code}
        onChange={(e) => handleCodeChange(e.target.value)}
        placeholder="Write your code here..."
        className="font-mono text-sm min-h-[200px] sm:min-h-[280px] resize-none bg-gray-900 text-gray-100 dark:bg-gray-950 leading-relaxed"
        data-testid="textarea-code"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />

      {/* Output Section - Collapsible on mobile */}
      {(output || testResults.length > 0) && (
        <Collapsible open={showOutput} onOpenChange={setShowOutput}>
          <Card className="bg-muted/50 overflow-hidden">
            <CollapsibleTrigger asChild>
              <CardHeader className="py-2 px-3 cursor-pointer hover:bg-muted/50 flex flex-row items-center justify-between">
                <CardTitle className="text-xs flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5" />
                  Output
                  {testResults.length > 0 && (
                    <Badge variant={testResults.every(r => r.passed) ? "default" : "destructive"} className="text-[10px] h-5">
                      {testResults.filter(r => r.passed).length}/{testResults.length}
                    </Badge>
                  )}
                </CardTitle>
                <ChevronDown className={`w-4 h-4 transition-transform ${showOutput ? "rotate-180" : ""}`} />
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="py-2 px-3">
                {testResults.length > 0 ? (
                  <div className="space-y-2">
                    {testResults.map((result, idx) => (
                      <div 
                        key={idx} 
                        className={`p-2 rounded-lg border text-xs ${
                          result.passed 
                            ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" 
                            : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-medium">Test {idx + 1}</span>
                          <Badge variant={result.passed ? "default" : "destructive"} className="text-[10px] h-5">
                            {result.passed ? <Check className="w-2.5 h-2.5 mr-0.5" /> : <X className="w-2.5 h-2.5 mr-0.5" />}
                            {result.passed ? "Pass" : "Fail"}
                          </Badge>
                        </div>
                        
                        {/* Mobile: Stack vertically, Desktop: Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                          <div>
                            <div className="text-muted-foreground mb-0.5">Input</div>
                            <pre className="bg-background p-1.5 rounded overflow-x-auto max-h-16 text-[10px]">{result.input || "(empty)"}</pre>
                          </div>
                          <div>
                            <div className="text-muted-foreground mb-0.5">Expected</div>
                            <pre className="bg-background p-1.5 rounded overflow-x-auto max-h-16 text-[10px]">{result.expectedOutput}</pre>
                          </div>
                          <div>
                            <div className="text-muted-foreground mb-0.5">Actual</div>
                            <pre className="bg-background p-1.5 rounded overflow-x-auto max-h-16 text-[10px]">{result.actualOutput || "(empty)"}</pre>
                          </div>
                        </div>
                        {result.error && (
                          <div className="mt-1.5 text-red-600 dark:text-red-400 text-[10px]">
                            Error: {result.error}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <pre className="font-mono text-xs whitespace-pre-wrap max-h-32 overflow-y-auto" data-testid="code-output">{output}</pre>
                )}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}
    </div>
  );
}
