
"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import type { OnMount } from "@monaco-editor/react";

import {
    Code2,
    Play,
    RotateCcw,
    Send,
} from "lucide-react";

const MonacoEditor = dynamic(
    () => import("@monaco-editor/react"),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full items-center justify-center bg-background text-xs text-muted-foreground">
                Loading Monaco Editor...
            </div>
        ),
    }
);

export type ProgrammingLanguage =
    | "python"
    | "javascript"
    | "typescript"
    | "java"
    | "cpp";

export type LanguageStarterCode = Partial<
    Record<ProgrammingLanguage, string>
>;

export interface CodeEditorHandle {
    run: () => void;
    submit: () => void;
    reset: () => void;
}

interface CodeEditorProps {
    initialCode?: string;
    starterCode?: LanguageStarterCode;

    onRun?: (
        code: string,
        language: ProgrammingLanguage
    ) => void | Promise<void>;

    onSubmit?: (
        code: string,
        language: ProgrammingLanguage
    ) => void | Promise<void>;

    onCodeChange?: (code: string) => void;
}

const LANGUAGES: {
    value: ProgrammingLanguage;
    label: string;
}[] = [
        { value: "python", label: "Python" },
        { value: "javascript", label: "JavaScript" },
        { value: "typescript", label: "TypeScript" },
        { value: "java", label: "Java" },
        { value: "cpp", label: "C++" },
    ];

const DEFAULT_STARTER_CODE: Record<ProgrammingLanguage, string> = {
    python: `def solve():
    # Write your solution here
    pass


if __name__ == "__main__":
    solve()
`,

    javascript: `function solve() {
    // Write your solution here
}

solve();
`,

    typescript: `function solve(): void {
    // Write your solution here
}

solve();
`,

    java: `public class Main {
    public static void main(String[] args) {
        solve();
    }

    static void solve() {
        // Write your solution here
    }
}
`,

    cpp: `#include <bits/stdc++.h>
using namespace std;

void solve() {
    // Write your solution here
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    solve();

    return 0;
}
`,
};

export const CodeEditor = React.forwardRef<
    CodeEditorHandle,
    CodeEditorProps
>(function CodeEditor(
    {
        initialCode,
        starterCode,
        onRun,
        onSubmit,
        onCodeChange,
    },
    ref
) {
    const { resolvedTheme } = useTheme();

    const [language, setLanguage] =
        React.useState<ProgrammingLanguage>("python");

    const getStarterCode = React.useCallback(
        (selectedLanguage: ProgrammingLanguage) => {
            const problemTemplate = starterCode?.[selectedLanguage];

            if (problemTemplate !== undefined) {
                return problemTemplate;
            }

            if (
                selectedLanguage === "python" &&
                initialCode !== undefined
            ) {
                return initialCode;
            }

            return DEFAULT_STARTER_CODE[selectedLanguage];
        },
        [starterCode, initialCode]
    );

    const [code, setCode] = React.useState(
        () =>
            starterCode?.python ??
            initialCode ??
            DEFAULT_STARTER_CODE.python
    );

    const [isRunning, setIsRunning] = React.useState(false);
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const codeRef = React.useRef(code);
    const languageRef = React.useRef(language);

    const runningRef = React.useRef(false);
    const submittingRef = React.useRef(false);

    const updateCode = React.useCallback(
        (nextCode: string) => {
            codeRef.current = nextCode;
            setCode(nextCode);
            onCodeChange?.(nextCode);
        },
        [onCodeChange]
    );

    const handleRun = React.useCallback(async () => {
        if (!onRun || runningRef.current || submittingRef.current) {
            return;
        }

        runningRef.current = true;
        setIsRunning(true);

        try {
            await onRun(
                codeRef.current,
                languageRef.current
            );
        } finally {
            runningRef.current = false;
            setIsRunning(false);
        }
    }, [onRun]);

    const handleSubmit = React.useCallback(async () => {
        if (!onSubmit || submittingRef.current || runningRef.current) {
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);

        try {
            await onSubmit(
                codeRef.current,
                languageRef.current
            );
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }, [onSubmit]);

    const handleReset = React.useCallback(() => {
        updateCode(getStarterCode(languageRef.current));
    }, [getStarterCode, updateCode]);

    React.useImperativeHandle(
        ref,
        () => ({
            run: handleRun,
            submit: handleSubmit,
            reset: handleReset,
        }),
        [handleRun, handleSubmit, handleReset]
    );

    const handleLanguageChange = (
        nextLanguage: ProgrammingLanguage
    ) => {
        languageRef.current = nextLanguage;
        setLanguage(nextLanguage);

        updateCode(getStarterCode(nextLanguage));
    };

    const handleEditorMount: OnMount = (editor, monaco) => {
        editor.focus();

        const model = editor.getModel();

        if (model) {
            monaco.editor.setModelLanguage(
                model,
                languageRef.current
            );
        }
    };

    return (
        <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card">

            {/* Editor Header */}
            <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                    <Code2 className="size-4 text-muted-foreground" />
                    Code
                </div>

                <div className="flex items-center gap-1">
                    <select
                        value={language}
                        onChange={(event) =>
                            handleLanguageChange(
                                event.target.value as ProgrammingLanguage
                            )
                        }
                        aria-label="Select programming language"
                        className="h-8 max-w-32 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
                    >
                        {LANGUAGES.map((item) => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={handleReset}
                        title="Reset code (Ctrl + Shift + R)"
                        aria-label="Reset code"
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <RotateCcw className="size-3.5" />
                    </button>
                </div>
            </div>

            {/* Monaco Editor */}
            <div className="min-h-0 flex-1 overflow-hidden bg-background">
                <MonacoEditor
                    height="100%"
                    language={language}
                    value={code}
                    theme={
                        resolvedTheme === "dark"
                            ? "vs-dark"
                            : "light"
                    }
                    onMount={handleEditorMount}
                    onChange={(value) => updateCode(value ?? "")}
                    loading={
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            Initializing editor...
                        </div>
                    }
                    options={{
                        automaticLayout: true,

                        minimap: {
                            enabled: false,
                        },

                        fontSize: 13,
                        lineHeight: 22,
                        fontFamily:
                            "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                        fontLigatures: true,

                        padding: {
                            top: 14,
                            bottom: 14,
                        },

                        tabSize: 4,
                        insertSpaces: true,
                        autoIndent: "full",
                        formatOnPaste: true,
                        formatOnType: true,
                        wordWrap: "off",
                        scrollBeyondLastLine: false,
                        scrollBeyondLastColumn: 4,

                        smoothScrolling: true,
                        cursorBlinking: "smooth",
                        cursorSmoothCaretAnimation: "on",
                        renderLineHighlight: "all",
                        roundedSelection: true,

                        folding: true,
                        foldingHighlight: true,
                        bracketPairColorization: {
                            enabled: true,
                        },

                        guides: {
                            indentation: true,
                            bracketPairs: true,
                        },

                        quickSuggestions: true,
                        suggestOnTriggerCharacters: true,
                        acceptSuggestionOnEnter: "on",

                        lineNumbers: "on",
                        glyphMargin: false,
                        overviewRulerBorder: false,
                        hideCursorInOverviewRuler: true,

                        contextmenu: true,
                        mouseWheelZoom: true,
                        readOnly: false,
                    }}
                />
            </div>

            {/* Editor Actions */}
            <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2">
                <span className="text-[11px] text-muted-foreground">
                    {LANGUAGES.find(
                        (item) => item.value === language
                    )?.label}
                </span>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={!onRun || isRunning || isSubmitting}
                        onClick={handleRun}
                        title="Run code (Ctrl + Enter)"
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Play className="size-3.5" />
                        {isRunning ? "Running..." : "Run"}
                    </button>

                    <button
                        type="button"
                        disabled={!onSubmit || isSubmitting || isRunning}
                        onClick={handleSubmit}
                        title="Submit solution (Ctrl + Shift + Enter)"
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send className="size-3.5" />
                        {isSubmitting ? "Submitting..." : "Submit"}
                    </button>
                </div>
            </div>
        </section>
    );
});

CodeEditor.displayName = "CodeEditor";
