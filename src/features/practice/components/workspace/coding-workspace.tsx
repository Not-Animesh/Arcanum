
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
    Code2,
    Clock3,
    FileCode2,
    MessageSquare,
    Play,
    Send,
} from "lucide-react";

import {
    executeCode,
    type FunctionExecutionConfig,
} from "../../lib/execute-code";

import { WorkspaceHeader } from "./workspace-header";
import {
    ProblemDescription,
    type ProblemExample,
    type ProblemDetails,
} from "./problem-description";
import {
    CodeEditor,
    type CodeEditorHandle,
    type ProgrammingLanguage,
    type LanguageStarterCode,
} from "./code-editor";
import {
    WorkspaceConsole,
    type WorkspaceTestCase,
    type TestCaseResult,
    type ExecutionResult,
} from "./workspace-console";
import { SolutionPanel } from "./solution-panel";

type WorkspaceTab =
    | "problem"
    | "solution"
    | "submissions"
    | "peer-solutions";

type ConsoleTab = "test-cases" | "output";

interface ActivityRecord {
    id: string;
    type: "run" | "submit";
    language: ProgrammingLanguage;
    date: number;
    status: string;
    summary: string;
}

interface CodingWorkspaceProps {
    sheetId: string;
    problemId: string;
    problemNumber?: number;
    totalProblems?: number;

    title: string;
    difficulty?: "Easy" | "Medium" | "Hard";

    description: string;
    examples?: ProblemExample[];
    constraints?: string[];
    hints?: string[];
    details?: ProblemDetails;

    previousHref?: string;
    nextHref?: string;

    originalUrl?: string;
    articleUrl?: string | null;
    videoUrl?: string | null;

    initialCode?: string;
    starterCode?: LanguageStarterCode;

    testCases?: WorkspaceTestCase[];

    executionConfig?: FunctionExecutionConfig;
}

const LANGUAGE_LABELS: Record<ProgrammingLanguage, string> = {
    python: "Python",
    javascript: "JavaScript",
    typescript: "TypeScript",
    java: "Java",
    cpp: "C++",
};

const WORKSPACE_TABS: {
    id: WorkspaceTab;
    label: string;
    icon: React.ElementType;
}[] = [
        { id: "problem", label: "Problem", icon: FileCode2 },
        { id: "solution", label: "Solution", icon: Code2 },
        { id: "submissions", label: "Submissions", icon: Clock3 },
        { id: "peer-solutions", label: "Peer Solutions", icon: MessageSquare },
    ];

function normalizeOutput(value: string): string {
    return value.replace(/\r\n/g, "\n").trim();
}

export function CodingWorkspace({
    sheetId,
    problemId,
    problemNumber,
    totalProblems,
    title,
    difficulty,
    description,
    examples = [],
    constraints = [],
    hints = [],
    details,
    previousHref,
    nextHref,
    originalUrl,
    articleUrl,
    videoUrl,
    initialCode,
    starterCode,
    testCases = [],
    executionConfig,
}: CodingWorkspaceProps) {
    const router = useRouter();
    const editorRef = React.useRef<CodeEditorHandle>(null);

    // Left panel tabs
    const [activeTab, setActiveTab] =
        React.useState<WorkspaceTab>("problem");

    // Right panel console tabs
    const [activeConsoleTab, setActiveConsoleTab] =
        React.useState<ConsoleTab>("test-cases");

    const [result, setResult] = React.useState<ExecutionResult>({
        status: "idle",
    });

    const [testResults, setTestResults] = React.useState<TestCaseResult[]>([]);
    const [isRunning, setIsRunning] = React.useState(false);
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const [activity, setActivity] = React.useState<ActivityRecord[]>([]);

    const addActivity = React.useCallback((record: ActivityRecord) => {
        setActivity((current) => [record, ...current]);
    }, []);

    // --------------------------------------------------
    // RUN CODE
    // --------------------------------------------------

    const handleRun = async (
        code: string,
        language: ProgrammingLanguage,
    ) => {
        if (isRunning || isSubmitting) return;

        setIsRunning(true);
        setActiveConsoleTab("output");
        setTestResults([]);
        setResult({ status: "running" });

        try {
            if (testCases.length === 0) {
                const execution = await executeCode(
                    code,
                    language,
                    "",
                    executionConfig,
                );

                setResult(execution);

                addActivity({
                    id: crypto.randomUUID(),
                    type: "run",
                    language,
                    date: Date.now(),
                    status:
                        execution.status === "executed"
                            ? "Executed"
                            : "Error",
                    summary:
                        execution.error ??
                        execution.output ??
                        "Code execution completed.",
                });

                return;
            }

            const completedResults: TestCaseResult[] = [];

            // Execute test cases sequentially.
            for (const testCase of testCases) {
                try {
                    const execution = await executeCode(
                        code,
                        language,
                        testCase.input,
                        executionConfig,
                    );

                    let caseResult: TestCaseResult;

                    if (execution.status !== "executed") {
                        caseResult = {
                            testCaseId: testCase.id,
                            status: "error",
                            actualOutput: execution.output,
                            expectedOutput: testCase.expectedOutput,
                            error:
                                execution.error ??
                                "Code execution failed.",
                            runtime: execution.runtime,
                            memory: execution.memory,
                        };
                    } else if (testCase.expectedOutput == null) {
                        caseResult = {
                            testCaseId: testCase.id,
                            status: "executed",
                            actualOutput: execution.output,
                            runtime: execution.runtime,
                            memory: execution.memory,
                        };
                    } else {
                        const passed =
                            normalizeOutput(execution.output ?? "") ===
                            normalizeOutput(testCase.expectedOutput);

                        caseResult = {
                            testCaseId: testCase.id,
                            status: passed ? "passed" : "failed",
                            actualOutput: execution.output,
                            expectedOutput: testCase.expectedOutput,
                            runtime: execution.runtime,
                            memory: execution.memory,
                        };
                    }

                    completedResults.push(caseResult);
                    setTestResults([...completedResults]);
                } catch {
                    const caseResult: TestCaseResult = {
                        testCaseId: testCase.id,
                        status: "error",
                        expectedOutput: testCase.expectedOutput,
                        error: "Unable to execute this test case.",
                    };

                    completedResults.push(caseResult);
                    setTestResults([...completedResults]);
                }
            }

            const passedCount = completedResults.filter(
                (item) => item.status === "passed",
            ).length;

            const failedCount = completedResults.filter(
                (item) => item.status === "failed",
            ).length;

            const errorCount = completedResults.filter(
                (item) => item.status === "error",
            ).length;

            const unverifiedCount = completedResults.filter(
                (item) => item.status === "executed",
            ).length;

            const summary = [
                `${passedCount} passed`,
                `${failedCount} failed`,
                `${errorCount} errors`,
                ...(unverifiedCount > 0
                    ? [`${unverifiedCount} unverified`]
                    : []),
            ].join(" · ");

            setResult({
                status:
                    errorCount > 0
                        ? "error"
                        : failedCount > 0
                            ? "wrong-answer"
                            : "executed",
                output: summary,
            });

            addActivity({
                id: crypto.randomUUID(),
                type: "run",
                language,
                date: Date.now(),
                status:
                    errorCount > 0
                        ? "Error"
                        : failedCount > 0
                            ? "Failed"
                            : "Executed",
                summary,
            });
        } catch {
            setResult({
                status: "error",
                error: "Unable to connect to the execution service.",
            });

            addActivity({
                id: crypto.randomUUID(),
                type: "run",
                language,
                date: Date.now(),
                status: "Error",
                summary: "Unable to connect to the execution service.",
            });
        } finally {
            setIsRunning(false);
        }
    };

    // --------------------------------------------------
    // SUBMIT CODE
    // --------------------------------------------------

    const handleSubmit = async (
        submittedCode: string,
        selectedLanguage: ProgrammingLanguage,
    ) => {
        if (isRunning || isSubmitting) return;

        setIsSubmitting(true);
        setActiveTab("submissions");

        try {
            // Server-side submission judging is not connected yet.
            addActivity({
                id: crypto.randomUUID(),
                type: "submit",
                language: selectedLanguage,
                date: Date.now(),
                status: "Not judged",
                summary:
                    "Submission attempt recorded locally. Server-side judging is not connected yet.",
            });

            setResult({
                status: "error",
                error:
                    "Submission judging is not connected yet. " +
                    "Your code has not been evaluated.",
            });

            void submittedCode;
        } finally {
            setIsSubmitting(false);
        }
    };

    // --------------------------------------------------
    // KEYBOARD SHORTCUTS
    // --------------------------------------------------

    React.useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            const target = event.target as HTMLElement | null;

            const isInsideMonaco = Boolean(
                target?.closest(".monaco-editor"),
            );

            const isEditableOutsideMonaco =
                Boolean(
                    target?.closest(
                        'input, select, textarea, [contenteditable="true"]',
                    ),
                ) && !isInsideMonaco;

            if (isEditableOutsideMonaco) return;

            const modKey = event.ctrlKey || event.metaKey;

            // Submit: Ctrl + Shift + Enter
            if (modKey && event.shiftKey && event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                editorRef.current?.submit();
                return;
            }

            // Run: Ctrl + Enter
            if (modKey && !event.shiftKey && event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                editorRef.current?.run();
                return;
            }

            // Reset: Ctrl + Shift + R
            if (
                modKey &&
                event.shiftKey &&
                event.key.toLowerCase() === "r"
            ) {
                event.preventDefault();
                event.stopPropagation();
                editorRef.current?.reset();
                return;
            }

            // Shortcuts dialog: Ctrl + Shift + /
            if (modKey && event.shiftKey && event.key === "/") {
                event.preventDefault();
                event.stopPropagation();

                window.dispatchEvent(
                    new Event("arcanum:toggle-shortcuts"),
                );
                return;
            }

            // Previous problem: Alt + Left
            if (event.altKey && event.key === "ArrowLeft" && previousHref) {
                event.preventDefault();
                event.stopPropagation();
                router.push(previousHref);
                return;
            }

            // Next problem: Alt + Right
            if (event.altKey && event.key === "ArrowRight" && nextHref) {
                event.preventDefault();
                event.stopPropagation();
                router.push(nextHref);
            }
        }

        window.addEventListener("keydown", handleKeyDown, true);

        return () => {
            window.removeEventListener("keydown", handleKeyDown, true);
        };
    }, [previousHref, nextHref, router]);

    // --------------------------------------------------
    // WORKSPACE UI
    // --------------------------------------------------

    return (
        <div className="flex h-dvh min-h-[600px] w-full flex-col overflow-hidden bg-background text-foreground">
            <WorkspaceHeader
                title={title}
                difficulty={difficulty}
                problemId={problemId}
                problemNumber={problemNumber}
                totalProblems={totalProblems}
                previousHref={previousHref}
                nextHref={nextHref}
                originalUrl={originalUrl}
                articleUrl={articleUrl}
                videoUrl={videoUrl}
            />

            <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden p-3 lg:grid-cols-2">
                {/* LEFT: Rounded panel with four tabs */}
                <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card">
                    <div
                        role="tablist"
                        aria-label="Workspace sections"
                        className="flex h-12 shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-3"
                    >
                        {WORKSPACE_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const selected = activeTab === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`relative inline-flex h-full shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-medium transition-colors ${selected
                                            ? "border-primary text-primary"
                                            : "border-transparent text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    <Icon className="size-4" />
                                    {tab.label}

                                    {tab.id === "submissions" &&
                                        activity.length > 0 && (
                                            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px]">
                                                {activity.length}
                                            </span>
                                        )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="min-h-0 flex-1 overflow-hidden">
                        {activeTab === "problem" && (
                            <ProblemDescription
                                title={title}
                                description={description}
                                examples={examples}
                                constraints={constraints}
                                hints={hints}
                                details={details}
                            />
                        )}

                        {activeTab === "solution" && (
                            <SolutionPanel
                                sheetId={sheetId}
                                problemId={problemId}
                            />
                        )}

                        {activeTab === "submissions" && (
                            <div className="h-full space-y-4 overflow-y-auto p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-sm font-semibold">
                                            Submissions & Run History
                                        </h2>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Activity for this question.
                                        </p>
                                    </div>

                                    <span className="text-xs text-muted-foreground">
                                        {activity.length} records
                                    </span>
                                </div>

                                {activity.length === 0 ? (
                                    <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-border p-5 text-center">
                                        <Clock3 className="mb-3 size-6 text-muted-foreground" />
                                        <p className="text-sm font-medium">
                                            No activity yet
                                        </p>
                                        <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                                            Run your code or submit an attempt.
                                            Its history will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    activity.map((item) => (
                                        <article
                                            key={item.id}
                                            className="overflow-hidden rounded-lg border border-border"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-3 p-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                                                        {item.type === "run" ? (
                                                            <Play className="size-4 text-muted-foreground" />
                                                        ) : (
                                                            <Send className="size-4 text-muted-foreground" />
                                                        )}
                                                    </div>

                                                    <div>
                                                        <p className="text-xs font-medium">
                                                            {item.type === "run"
                                                                ? "Run"
                                                                : "Submission"}
                                                            {" · "}
                                                            {LANGUAGE_LABELS[item.language]}
                                                        </p>
                                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                                            {new Date(item.date).toLocaleString()}
                                                        </p>
                                                    </div>
                                                </div>

                                                <span className="rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground">
                                                    {item.status}
                                                </span>
                                            </div>

                                            <div className="border-t border-border px-3 py-3 text-xs leading-5 text-muted-foreground">
                                                {item.summary}
                                            </div>
                                        </article>
                                    ))
                                )}

                                {(isRunning || isSubmitting) && (
                                    <p className="text-xs text-muted-foreground">
                                        {isRunning
                                            ? "Running code..."
                                            : "Recording submission..."}
                                    </p>
                                )}
                            </div>
                        )}

                        {activeTab === "peer-solutions" && (
                            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                <MessageSquare className="mb-3 size-7 text-muted-foreground" />
                                <h2 className="text-sm font-semibold">
                                    Peer Solutions
                                </h2>
                                <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
                                    Community-shared solutions for this problem
                                    will appear here when solution sharing is enabled.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* RIGHT: Editor and execution console */}
                <section className="flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
                    {/* Code Editor */}
                    <div className="min-h-0 flex-[6] overflow-hidden">
                        <CodeEditor
                            ref={editorRef}
                            initialCode={initialCode}
                            starterCode={starterCode}
                            onRun={handleRun}
                            onSubmit={handleSubmit}
                        />
                    </div>

                    {/* Execution Console */}
                    <div className="min-h-0 flex-[4] overflow-hidden rounded-xl border border-border bg-card">
                        <WorkspaceConsole
                            testCases={testCases}
                            testResults={testResults}
                            isRunning={isRunning}
                            result={result}
                            activeTab={activeConsoleTab}
                            onActiveTabChange={setActiveConsoleTab}
                        />
                    </div>
                </section>
            </main>
        </div>
    );
}
