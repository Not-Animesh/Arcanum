"use client";

import * as React from "react";
import {
    CheckCircle2,
    CircleAlert,
    Clock3,
    Code2,
    LoaderCircle,
    Terminal,
    XCircle,
} from "lucide-react";

export interface WorkspaceTestCase {
    id: string;
    input: string;
    expectedOutput?: string;
}

export type ExecutionStatus =
    | "idle"
    | "running"
    | "executed"
    | "accepted"
    | "wrong-answer"
    | "error";

export interface ExecutionResult {
    status: ExecutionStatus;
    output?: string;
    expectedOutput?: string;
    error?: string;
    runtime?: string;
    memory?: string;
}

export interface TestCaseResult {
    testCaseId: string;
    status: "passed" | "failed" | "error" | "executed";
    actualOutput?: string;
    expectedOutput?: string;
    error?: string;
    runtime?: string;
    memory?: string;
}

type ConsoleTab = "test-cases" | "output";

interface WorkspaceConsoleProps {
    testCases?: WorkspaceTestCase[];
    testResults?: TestCaseResult[];
    isRunning?: boolean;
    result: ExecutionResult;
    activeTab: ConsoleTab;
    onActiveTabChange: (tab: ConsoleTab) => void;
}

function StatusIcon({
    status,
}: {
    status: TestCaseResult["status"] | ExecutionStatus;
}) {
    if (status === "running") {
        return <LoaderCircle className="size-4 animate-spin text-primary" />;
    }

    if (status === "passed" || status === "accepted") {
        return (
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
        );
    }

    if (status === "failed" || status === "wrong-answer") {
        return <XCircle className="size-4 text-destructive" />;
    }

    if (status === "error") {
        return <CircleAlert className="size-4 text-destructive" />;
    }

    return <Terminal className="size-4 text-muted-foreground" />;
}

function CodeOutput({
    label,
    value,
    emptyLabel = "No output",
}: {
    label: string;
    value?: string;
    emptyLabel?: string;
}) {
    return (
        <div className="min-w-0 space-y-1.5">
            <p className="text-[11px] font-medium text-muted-foreground">
                {label}
            </p>

            <pre className="max-h-28 min-h-10 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted/30 p-2.5 font-mono text-[11px] leading-5">
                {value?.length ? value : emptyLabel}
            </pre>
        </div>
    );
}

function CaseStatus({
    status,
}: {
    status?: TestCaseResult["status"];
}) {
    if (!status) return null;

    const labels = {
        passed: "Passed",
        failed: "Failed",
        error: "Error",
        executed: "Executed",
    };

    return (
        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <StatusIcon status={status} />
            {labels[status]}
        </span>
    );
}

export function WorkspaceConsole({
    testCases = [],
    testResults = [],
    isRunning = false,
    result,
    activeTab,
    onActiveTabChange,
}: WorkspaceConsoleProps) {
    const [selectedTestCase, setSelectedTestCase] = React.useState(0);
    const [selectedOutputCase, setSelectedOutputCase] = React.useState(0);

    React.useEffect(() => {
        setSelectedTestCase((current) =>
            Math.min(current, Math.max(0, testCases.length - 1)),
        );

        setSelectedOutputCase((current) =>
            Math.min(current, Math.max(0, testCases.length - 1)),
        );
    }, [testCases.length]);

    const passedCount = testResults.filter(
        (item) => item.status === "passed",
    ).length;

    const failedCount = testResults.filter(
        (item) => item.status === "failed",
    ).length;

    const errorCount = testResults.filter(
        (item) => item.status === "error",
    ).length;

    const currentTestCase = testCases[selectedTestCase];

    const currentOutputCase = testCases[selectedOutputCase];

    const currentTestResult = currentTestCase
        ? testResults.find(
            (item) => item.testCaseId === currentTestCase.id,
        )
        : undefined;

    const currentOutputResult = currentOutputCase
        ? testResults.find(
            (item) => item.testCaseId === currentOutputCase.id,
        )
        : undefined;

    return (
        <section className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
            {/* Main console tabs */}
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-3">
                <div className="flex h-full items-center gap-5">
                    <button
                        type="button"
                        onClick={() => onActiveTabChange("test-cases")}
                        className={`relative flex h-full items-center gap-2 text-xs font-medium transition-colors ${activeTab === "test-cases"
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        <Code2 className="size-3.5" />
                        Test Cases

                        {activeTab === "test-cases" && (
                            <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                        )}

                        {testCases.length > 0 && (
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                {testCases.length}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => onActiveTabChange("output")}
                        className={`relative flex h-full items-center gap-2 text-xs font-medium transition-colors ${activeTab === "output"
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        <Terminal className="size-3.5" />
                        Output

                        {activeTab === "output" && (
                            <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                        )}
                    </button>
                </div>

                {isRunning ? (
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-primary">
                        <LoaderCircle className="size-3.5 animate-spin" />
                        Running
                    </span>
                ) : testResults.length > 0 ? (
                    <span className="text-[10px] text-muted-foreground">
                        {passedCount} passed
                        {failedCount > 0 && ` · ${failedCount} failed`}
                        {errorCount > 0 && ` · ${errorCount} errors`}
                    </span>
                ) : null}
            </div>

            {/* TEST CASES TAB */}
            {activeTab === "test-cases" && (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    {testCases.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                            <Code2 className="size-5 text-muted-foreground/60" />
                            <p className="text-xs font-medium">
                                No sample test cases available
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Test cases will appear here when added.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Case selector */}
                            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
                                {testCases.map((testCase, index) => {
                                    const caseResult = testResults.find(
                                        (item) =>
                                            item.testCaseId === testCase.id,
                                    );

                                    const selected =
                                        selectedTestCase === index;

                                    return (
                                        <button
                                            key={testCase.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedTestCase(index)
                                            }
                                            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors ${selected
                                                    ? "bg-muted text-foreground"
                                                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                                }`}
                                        >
                                            {caseResult && (
                                                <StatusIcon
                                                    status={caseResult.status}
                                                />
                                            )}
                                            Case {index + 1}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Selected case content */}
                            {currentTestCase && (
                                <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium">
                                            Case {selectedTestCase + 1}
                                        </span>
                                        <CaseStatus
                                            status={currentTestResult?.status}
                                        />
                                    </div>

                                    <CodeOutput
                                        label="Input"
                                        value={currentTestCase.input}
                                    />

                                    <CodeOutput
                                        label="Expected Output"
                                        value={currentTestCase.expectedOutput}
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* OUTPUT TAB */}
            {activeTab === "output" && (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    {isRunning && (
                        <div className="flex shrink-0 items-center gap-2 border-b border-primary/20 bg-primary/5 px-3 py-2 text-[11px] text-primary">
                            <LoaderCircle className="size-3.5 animate-spin" />
                            Executing code and running sample tests...
                        </div>
                    )}

                    {testResults.length > 0 ? (
                        <>
                            {/* Results summary */}
                            <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-3 py-2 text-[10px]">
                                <span className="font-medium text-foreground">
                                    Results
                                </span>
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    {passedCount} passed
                                </span>
                                <span className="text-destructive">
                                    {failedCount} failed
                                </span>
                                {errorCount > 0 && (
                                    <span className="text-destructive">
                                        {errorCount} errors
                                    </span>
                                )}
                            </div>

                            {/* Output case selector */}
                            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
                                {testCases.map((testCase, index) => {
                                    const caseResult = testResults.find(
                                        (item) =>
                                            item.testCaseId === testCase.id,
                                    );

                                    if (!caseResult) return null;

                                    const selected =
                                        selectedOutputCase === index;

                                    return (
                                        <button
                                            key={testCase.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedOutputCase(index)
                                            }
                                            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors ${selected
                                                    ? "bg-muted text-foreground"
                                                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                                }`}
                                        >
                                            <StatusIcon
                                                status={caseResult.status}
                                            />
                                            Case {index + 1}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Selected output */}
                            {currentOutputResult ? (
                                <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium">
                                            Case {selectedOutputCase + 1}
                                        </span>
                                        <CaseStatus
                                            status={currentOutputResult.status}
                                        />
                                    </div>

                                    <CodeOutput
                                        label="Your Output"
                                        value={currentOutputResult.actualOutput}
                                    />

                                    <CodeOutput
                                        label="Expected Output"
                                        value={currentOutputResult.expectedOutput}
                                    />

                                    {currentOutputResult.error && (
                                        <div className="max-h-24 overflow-auto whitespace-pre-wrap break-words rounded-md border border-destructive/20 bg-destructive/5 p-2.5 font-mono text-[11px] leading-5 text-destructive">
                                            {currentOutputResult.error}
                                        </div>
                                    )}

                                    {(currentOutputResult.runtime ||
                                        currentOutputResult.memory) && (
                                            <div className="flex flex-wrap gap-4 text-[10px] text-muted-foreground">
                                                {currentOutputResult.runtime && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock3 className="size-3" />
                                                        Runtime:{" "}
                                                        {currentOutputResult.runtime}
                                                    </span>
                                                )}
                                                {currentOutputResult.memory && (
                                                    <span>
                                                        Memory:{" "}
                                                        {currentOutputResult.memory}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                </div>
                            ) : (
                                <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
                                    No result available for this case yet.
                                </div>
                            )}
                        </>
                    ) : result.status === "idle" ||
                        result.status === "running" ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                            <Terminal className="size-5 text-muted-foreground/60" />
                            <p className="text-xs font-medium">
                                No execution output yet
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Run your code to see the results here.
                            </p>
                        </div>
                    ) : (
                        <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                            <div className="flex items-center gap-2 text-xs font-medium">
                                <StatusIcon status={result.status} />
                                {result.status === "executed"
                                    ? "Execution completed"
                                    : result.status === "error"
                                        ? "Execution error"
                                        : result.status}
                            </div>

                            {result.output && (
                                <CodeOutput
                                    label="Output"
                                    value={result.output}
                                />
                            )}

                            {result.error && (
                                <div className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-md border border-destructive/20 bg-destructive/5 p-2.5 font-mono text-[11px] leading-5 text-destructive">
                                    {result.error}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}