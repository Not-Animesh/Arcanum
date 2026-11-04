"use client";

import * as React from "react";
import {
    Check,
    ChevronDown,
    CircleHelp,
    Code2,
    Copy,
    LoaderCircle,
} from "lucide-react";

import type { ProgrammingLanguage } from "./code-editor";

type SolutionLanguage = ProgrammingLanguage | "all";

interface ReferenceSolution {
    code: string;
    validated?: boolean;
}

type Solutions = Record<
    ProgrammingLanguage,
    ReferenceSolution | null
>;

interface SolutionPanelProps {
    sheetId: string;
    problemId: string;
}

const LANGUAGES: {
    value: SolutionLanguage;
    label: string;
}[] = [
        { value: "javascript", label: "JavaScript" },
        { value: "typescript", label: "TypeScript" },
        { value: "cpp", label: "C++" },
        { value: "python", label: "Python" },
        { value: "java", label: "Java" },
        { value: "all", label: "All" },
    ];

const LANGUAGE_ORDER: ProgrammingLanguage[] = [
    "javascript",
    "typescript",
    "cpp",
    "python",
    "java",
];

const LANGUAGE_LABELS: Record<ProgrammingLanguage, string> = {
    javascript: "JavaScript",
    typescript: "TypeScript",
    cpp: "C++",
    python: "Python",
    java: "Java",
};

export function SolutionPanel({
    sheetId,
    problemId,
}: SolutionPanelProps) {
    const [language, setLanguage] =
        React.useState<SolutionLanguage>("javascript");

    const [solutions, setSolutions] =
        React.useState<Solutions | null>(null);

    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [copied, setCopied] =
        React.useState<ProgrammingLanguage | null>(null);

    React.useEffect(() => {
        const controller = new AbortController();

        async function loadSolutions() {
            setLoading(true);
            setError(null);
            setSolutions(null);

            try {
                const response = await fetch(
                    `/api/practice/${encodeURIComponent(sheetId)}/${encodeURIComponent(problemId)}/solutions`,
                    {
                        signal: controller.signal,
                        cache: "no-store",
                    },
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error ?? "Unable to load solutions.",
                    );
                }

                setSolutions(data.solutions as Solutions);
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load solutions.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadSolutions();

        return () => controller.abort();
    }, [sheetId, problemId]);

    async function copySolution(
        selectedLanguage: ProgrammingLanguage,
        code: string,
    ) {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(selectedLanguage);

            window.setTimeout(() => {
                setCopied((current) =>
                    current === selectedLanguage ? null : current,
                );
            }, 1500);
        } catch {
            setError("Unable to copy the solution.");
        }
    }

    const visibleLanguages =
        language === "all" ? LANGUAGE_ORDER : [language];

    return (
        <section className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                    <Code2 className="size-4 text-muted-foreground" />
                    Reference Solution
                </div>

                <div className="relative">
                    <select
                        value={language}
                        onChange={(event) =>
                            setLanguage(event.target.value as SolutionLanguage)
                        }
                        aria-label="Select solution language"
                        className="h-8 appearance-none rounded-md border border-border bg-background py-1 pl-3 pr-8 text-xs outline-none hover:bg-muted focus:ring-1 focus:ring-ring"
                    >
                        {LANGUAGES.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>

                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                {loading ? (
                    <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-muted-foreground">
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading solutions...
                    </div>
                ) : error ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                        {error}
                    </div>
                ) : !solutions ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">
                        No reference solutions available.
                    </p>
                ) : (
                    visibleLanguages.map((item) => {
                        const solution = solutions[item];

                        return (
                            <article
                                key={item}
                                className="overflow-hidden rounded-lg border border-border"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-medium">
                                            {LANGUAGE_LABELS[item]}
                                        </span>

                                        {solution?.validated === true && (
                                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
                                                Validated
                                            </span>
                                        )}

                                        {solution?.validated === false && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                                <CircleHelp className="size-3" />
                                                Unverified
                                            </span>
                                        )}
                                    </div>

                                    {solution?.code && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void copySolution(
                                                    item,
                                                    solution.code,
                                                )
                                            }
                                            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                                        >
                                            {copied === item ? (
                                                <>
                                                    <Check className="size-3.5" />
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="size-3.5" />
                                                    Copy
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>

                                {solution?.code ? (
                                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
                                        <code>{solution.code}</code>
                                    </pre>
                                ) : (
                                    <p className="p-4 text-xs text-muted-foreground">
                                        Reference solution is not available for{" "}
                                        {LANGUAGE_LABELS[item]}.
                                    </p>
                                )}
                            </article>
                        );
                    })
                )}
            </div>
        </section>
    );
}