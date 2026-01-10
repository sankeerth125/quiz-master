import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Loader2, Check, X } from "lucide-react";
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
      },
      onError: (err) => {
        setOutput(`Execution failed: ${err.message}`);
      }
    });
  };

  const handleRunTests = () => {
    runTestCases({ language, code, testCases }, {
      onSuccess: (result) => {
        setTestResults(result.results);
        setOutput(`Passed ${result.passed}/${result.total} test cases`);
      },
      onError: (err) => {
        setOutput(`Test execution failed: ${err.message}`);
      }
    });
  };

  const languageLabels: Record<string, string> = {
    java: "Java",
    python: "Python",
    c: "C",
    cpp: "C++",
    javascript: "JavaScript"
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Select value={language} onValueChange={(v) => handleLanguageChange(v as SupportedLanguage)}>
          <SelectTrigger className="w-[180px]" data-testid="select-language">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {allowedLanguages.map(lang => (
              <SelectItem key={lang} value={lang}>{languageLabels[lang] || lang}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowCustomInput(!showCustomInput)}
          >
            {showCustomInput ? "Hide Input" : "Custom Input"}
          </Button>
          <Button 
            variant="outline" 
            onClick={handleRun} 
            disabled={isRunning || !code}
            data-testid="button-run-code"
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
            Run
          </Button>
          {testCases.length > 0 && (
            <Button 
              onClick={handleRunTests} 
              disabled={isTesting || !code}
              data-testid="button-run-tests"
            >
              {isTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 mr-1" />}
              Run Tests ({testCases.length})
            </Button>
          )}
        </div>
      </div>

      <Textarea
        value={code}
        onChange={(e) => handleCodeChange(e.target.value)}
        placeholder="Write your code here..."
        className="font-mono text-sm min-h-[300px] resize-none bg-gray-900 text-gray-100 dark:bg-gray-950"
        data-testid="textarea-code"
      />

      {showCustomInput && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Custom Input</label>
          <Textarea
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Enter custom input for your program..."
            className="font-mono text-sm h-20"
            data-testid="textarea-custom-input"
          />
        </div>
      )}

      {(output || testResults.length > 0) && (
        <Card className="bg-muted/50">
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Output</CardTitle>
          </CardHeader>
          <CardContent className="py-3">
            {testResults.length > 0 ? (
              <div className="space-y-2">
                {testResults.map((result, idx) => (
                  <div 
                    key={idx} 
                    className={`p-3 rounded-lg border text-sm ${
                      result.passed 
                        ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" 
                        : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">Test Case {idx + 1}</span>
                      <Badge variant={result.passed ? "default" : "destructive"}>
                        {result.passed ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                        {result.passed ? "Passed" : "Failed"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-muted-foreground mb-1">Input</div>
                        <pre className="bg-background p-2 rounded overflow-x-auto">{result.input || "(empty)"}</pre>
                      </div>
                      <div>
                        <div className="text-muted-foreground mb-1">Expected</div>
                        <pre className="bg-background p-2 rounded overflow-x-auto">{result.expectedOutput}</pre>
                      </div>
                      <div>
                        <div className="text-muted-foreground mb-1">Actual</div>
                        <pre className="bg-background p-2 rounded overflow-x-auto">{result.actualOutput || "(empty)"}</pre>
                      </div>
                    </div>
                    {result.error && (
                      <div className="mt-2 text-red-600 dark:text-red-400 text-xs">
                        Error: {result.error}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <pre className="font-mono text-sm whitespace-pre-wrap" data-testid="code-output">{output}</pre>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
