"use client";

import * as React from "react";
import {
    BookOpen,
    ChevronDown,
    Gauge,
    Lightbulb,
    ListChecks,
    TriangleAlert,
} from "lucide-react";

export interface ProblemExample {
    input: string;
    output: string;
    explanation?: string;
}

export interface ProblemDetails {
    moduleTitle?: string;
    topicTitle?: string;
    inputFormat?: string;
    outputFormat?: string;
    complexity?: { time: string; space: string } | null;
    signatures?: Partial<Record<string, string>>;
    topics?: string[];
    status?: "complete" | "partial" | "unverified" | "missing";
}

export interface ProblemDescriptionProps {
    title: string;
    description: string;
    examples?: ProblemExample[];
    constraints?: string[];
    hints?: string[];
    details?: ProblemDetails;
}

const LANGUAGE_LABELS: Record<string, string> = {
    python: "Python",
    javascript: "JavaScript",
    typescript: "TypeScript",
    java: "Java",
    cpp: "C++",
};

function RichText({ text }: { text: string }) {
    return (
        <>
            {text.split(/(`[^`]+`)/g).map((part, index) =>
                part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
                    <code
                        key={index}
                        className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground"
                    >
                        {part.slice(1, -1)}
                    </code>
                ) : (
                    <React.Fragment key={index}>{part}</React.Fragment>
                ),
            )}
        </>
    );
}

export function ProblemDescription({
    title,
    description,
    examples = [],
    constraints = [],
    hints = [],
    details,
}: ProblemDescriptionProps) {
    const [expandedHints, setExpandedHints] = React.useState<number[]>([]);

    function toggleHint(index: number) {
        setExpandedHints((current) =>
            current.includes(index)
                ? current.filter((item) => item !== index)
                : [...current, index],
        );
    }

    const signatures = Object.entries(details?.signatures ?? {}).filter(
        (entry): entry is [string, string] => Boolean(entry[1]),
    );

    const needsReview =
        details?.status === "partial" || details?.status === "unverified";

    return (
        <section className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
                <div className="space-y-3">
                    <h2 className="text-lg font-semibold tracking-tight">
                        {title}
                    </h2>

                    {(details?.moduleTitle || details?.topicTitle) && (
                        <p className="text-xs text-muted-foreground">
                            {[details.moduleTitle, details.topicTitle]
                                .filter(Boolean)
                                .join(" · ")}
                        </p>
                    )}

                    {needsReview && (
                        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
                            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                            <span>
                                This problem&apos;s content is still being verified
                                against its original source.
                            </span>
                        </div>
                    )}

                    <div className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                        <RichText text={description || "Problem description is not available yet."} />
                    </div>

                    {details?.inputFormat && (
                        <div className="space-y-1">
                            <h3 className="text-xs font-semibold">Input Format</h3>
                            <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                                <RichText text={details.inputFormat} />
                            </p>
                        </div>
                    )}

                    {details?.outputFormat && (
                        <div className="space-y-1">
                            <h3 className="text-xs font-semibold">Output Format</h3>
                            <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                                <RichText text={details.outputFormat} />
                            </p>
                        </div>
                    )}
                </div>

                {examples.length > 0 && (
                    <section className="space-y-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <ListChecks className="size-4 text-muted-foreground" />
                            Examples
                        </h3>

                        {examples.map((example, index) => (
                            <div key={index} className="space-y-2">
                                <h4 className="text-xs font-medium text-muted-foreground">
                                    Example {index + 1}
                                </h4>

                                <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs leading-6">
                                    <div>
                                        <span className="text-muted-foreground">Input:</span>
                                        <pre className="whitespace-pre-wrap break-words text-foreground">
                                            {example.input}
                                        </pre>
                                    </div>

                                    <div>
                                        <span className="text-muted-foreground">Output:</span>
                                        <pre className="whitespace-pre-wrap break-words text-foreground">
                                            {example.output}
                                        </pre>
                                    </div>

                                    {example.explanation && (
                                        <div className="border-t border-border pt-2 font-sans text-muted-foreground">
                                            <span className="font-medium text-foreground">
                                                Explanation:{" "}
                                            </span>
                                            <RichText text={example.explanation} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                {constraints.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold">Constraints</h3>
                        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
                            {constraints.map((constraint, index) => (
                                <li key={index} className="break-words">
                                    <RichText text={constraint} />
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {details?.complexity && (
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <Gauge className="size-4 text-muted-foreground" />
                            Expected Complexity
                        </h3>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                            <li>Time Complexity: {details.complexity.time}</li>
                            <li>Auxiliary Space: {details.complexity.space}</li>
                        </ul>
                    </section>
                )}

                {hints.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <Lightbulb className="size-4 text-muted-foreground" />
                            Hints
                        </h3>

                        {hints.map((hint, index) => {
                            const expanded = expandedHints.includes(index);

                            return (
                                <div
                                    key={index}
                                    className="overflow-hidden rounded-lg border border-border"
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggleHint(index)}
                                        aria-expanded={expanded}
                                        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium hover:bg-muted/50"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Lightbulb className="size-3.5 text-muted-foreground" />
                                            Hint {index + 1}
                                        </span>
                                        <ChevronDown
                                            className={`size-3.5 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""
                                                }`}
                                        />
                                    </button>

                                    {expanded && (
                                        <div className="border-t border-border bg-muted/30 px-3 py-3 text-xs leading-6 text-muted-foreground">
                                            <RichText text={hint} />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </section>
                )}

                {signatures.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold">Function Signatures</h3>
                        {signatures.map(([language, signature]) => (
                            <div key={language} className="space-y-1">
                                <span className="text-[11px] font-medium text-muted-foreground">
                                    {LANGUAGE_LABELS[language] ?? language}
                                </span>
                                <pre className="overflow-x-auto whitespace-pre rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs leading-5">
                                    {signature}
                                </pre>
                            </div>
                        ))}
                    </section>
                )}

                {details?.topics && details.topics.length > 0 && (
                    <section className="space-y-3">
                        <h3 className="text-sm font-semibold">Topics</h3>
                        <div className="flex flex-wrap gap-2">
                            {details.topics.map((topic) => (
                                <span
                                    key={topic}
                                    className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground"
                                >
                                    {topic}
                                </span>
                            ))}
                        </div>
                    </section>
                )}

                {!examples.length &&
                    !constraints.length &&
                    !hints.length &&
                    !details?.complexity &&
                    !signatures.length && (
                        <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                            Additional problem details are not available yet.
                        </div>
                    )}
            </div>
        </section>
    );
}