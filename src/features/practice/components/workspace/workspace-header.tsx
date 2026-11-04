"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";

import {
    ArrowLeft,
    Bookmark,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Keyboard,
    Maximize2,
    Minimize2,
    Moon,
    Sun,
    X,
} from "lucide-react";

interface WorkspaceHeaderProps {
    title: string;
    difficulty?: "Easy" | "Medium" | "Hard";
    problemId: string;
    problemNumber?: number;
    totalProblems?: number;
    previousHref?: string;
    nextHref?: string;
    originalUrl?: string;
    articleUrl?: string | null;
    videoUrl?: string | null;
}

const BOOKMARK_STORAGE_KEY = "arcanum-practice-bookmarks-v2";
const PROGRESS_EVENT = "arcanum:practice-progress-changed";

const difficultyStyles = {
    Easy: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    Medium:
        "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    Hard: "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
} satisfies Record<NonNullable<WorkspaceHeaderProps["difficulty"]>, string>;

const SHORTCUTS = [
    { label: "Run code", keys: ["Ctrl", "Enter"] },
    { label: "Submit solution", keys: ["Ctrl", "Shift", "Enter"] },
    { label: "Previous problem", keys: ["Alt", "←"] },
    { label: "Next problem", keys: ["Alt", "→"] },
    { label: "Show shortcuts", keys: ["Ctrl", "Shift", "/"] },
    { label: "Reset editor", keys: ["Ctrl", "Shift", "R"] },
] as const;

function subscribeToBookmarks(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener(PROGRESS_EVENT, callback);

    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(PROGRESS_EVENT, callback);
    };
}

function getBookmarksSnapshot() {
    try {
        return window.localStorage.getItem(BOOKMARK_STORAGE_KEY) ?? "[]";
    } catch {
        return "[]";
    }
}

function getServerBookmarksSnapshot() {
    return "[]";
}

function subscribeToMount() {
    return () => undefined;
}

function getClientMountedSnapshot() {
    return true;
}

function getServerMountedSnapshot() {
    return false;
}

function parseBookmarks(raw: string): string[] {
    try {
        const parsed: unknown = JSON.parse(raw);

        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed.filter(
            (item): item is string => typeof item === "string",
        );
    } catch {
        return [];
    }
}

function readBookmarks(): string[] {
    return parseBookmarks(getBookmarksSnapshot());
}

function ShortcutKey({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <kbd className="rounded border border-border bg-muted px-1.5 py-1 font-mono text-[10px] text-muted-foreground">
            {children}
        </kbd>
    );
}

export function WorkspaceHeader({
    title,
    difficulty = "Medium",
    problemId,
    problemNumber,
    totalProblems,
    previousHref,
    nextHref,
    originalUrl,
    articleUrl,
    videoUrl,
}: WorkspaceHeaderProps) {
    const { resolvedTheme, setTheme } = useTheme();

    // Hydration-safe mounted state.
    const mounted = React.useSyncExternalStore(
        subscribeToMount,
        getClientMountedSnapshot,
        getServerMountedSnapshot,
    );

    // Subscribe to bookmark changes across workspace components.
    const bookmarksRaw = React.useSyncExternalStore(
        subscribeToBookmarks,
        getBookmarksSnapshot,
        getServerBookmarksSnapshot,
    );

    const bookmarks = React.useMemo(
        () => parseBookmarks(bookmarksRaw),
        [bookmarksRaw],
    );

    const bookmarkId = `DSA::${problemId}`;
    const isBookmarked = bookmarks.includes(bookmarkId);

    const [isFullscreen, setIsFullscreen] = React.useState(false);
    const [shortcutsOpen, setShortcutsOpen] = React.useState(false);

    // Track fullscreen state.
    React.useEffect(() => {
        function handleFullscreenChange() {
            setIsFullscreen(Boolean(document.fullscreenElement));
        }

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange,
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange,
            );
        };
    }, []);

    // Close shortcuts dialog with Escape.
    React.useEffect(() => {
        if (!shortcutsOpen) return;

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setShortcutsOpen(false);
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [shortcutsOpen]);

    // Listen for the shortcuts event dispatched by CodingWorkspace.
    React.useEffect(() => {
        function handleToggleShortcuts() {
            setShortcutsOpen((current) => !current);
        }

        window.addEventListener(
            "arcanum:toggle-shortcuts",
            handleToggleShortcuts,
        );

        return () => {
            window.removeEventListener(
                "arcanum:toggle-shortcuts",
                handleToggleShortcuts,
            );
        };
    }, []);

    // Toggle problem bookmark.
    function toggleBookmark() {
        const currentBookmarks = readBookmarks();

        const updated = currentBookmarks.includes(bookmarkId)
            ? currentBookmarks.filter((id) => id !== bookmarkId)
            : [...currentBookmarks, bookmarkId];

        try {
            localStorage.setItem(
                BOOKMARK_STORAGE_KEY,
                JSON.stringify(updated),
            );

            // Notify other components, including the practice progress view.
            window.dispatchEvent(new Event(PROGRESS_EVENT));
        } catch {
            // Leave bookmark state unchanged if storage is unavailable.
        }
    }

    // Toggle application theme.
    function toggleTheme() {
        if (!mounted) return;

        setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }

    // Toggle browser fullscreen.
    async function toggleFullscreen() {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch (error) {
            console.error("Unable to toggle fullscreen:", error);
        }
    }

    // Available problem resources.
    const resources = [
        { label: "Original Problem", url: originalUrl },
        { label: "Article / Editorial", url: articleUrl },
        { label: "Video Explanation", url: videoUrl },
    ].filter(
        (resource): resource is { label: string; url: string } =>
            Boolean(resource.url),
    );

    return (
        <>
            <header className="sticky top-0 z-50 h-14 w-full shrink-0 border-b border-border bg-background">
                <div className="flex h-full items-center justify-between gap-3 px-3 sm:px-5">
                    {/* Left: Problem information */}
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <Link
                            href="/practice"
                            aria-label="Back to practice"
                            title="Back to Practice"
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <ArrowLeft className="size-4" />
                        </Link>

                        <div className="h-5 w-px shrink-0 bg-border" />

                        <div className="flex min-w-0 items-center gap-2">
                            <h1
                                title={title}
                                className="truncate text-sm font-semibold tracking-tight text-foreground"
                            >
                                {title}
                            </h1>

                            <span
                                className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${difficultyStyles[difficulty]}`}
                            >
                                {difficulty}
                            </span>

                            {problemNumber !== undefined &&
                                totalProblems !== undefined && (
                                    <span className="hidden shrink-0 text-[11px] tabular-nums text-muted-foreground sm:inline">
                                        {problemNumber} / {totalProblems}
                                    </span>
                                )}
                        </div>
                    </div>

                    {/* Right: Workspace actions */}
                    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        {/* Previous problem */}
                        {previousHref ? (
                            <Link
                                href={previousHref}
                                aria-label="Previous problem"
                                title="Previous problem (Alt + ←)"
                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <ChevronLeft className="size-4" />
                            </Link>
                        ) : (
                            <button
                                type="button"
                                disabled
                                aria-label="No previous problem"
                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground/30"
                            >
                                <ChevronLeft className="size-4" />
                            </button>
                        )}

                        {/* Next problem */}
                        {nextHref ? (
                            <Link
                                href={nextHref}
                                aria-label="Next problem"
                                title="Next problem (Alt + →)"
                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                                <ChevronRight className="size-4" />
                            </Link>
                        ) : (
                            <button
                                type="button"
                                disabled
                                aria-label="No next problem"
                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground/30"
                            >
                                <ChevronRight className="size-4" />
                            </button>
                        )}

                        <div className="mx-1 h-5 w-px bg-border" />

                        {/* Bookmark */}
                        <button
                            type="button"
                            onClick={toggleBookmark}
                            aria-label={
                                isBookmarked
                                    ? "Remove bookmark"
                                    : "Bookmark problem"
                            }
                            aria-pressed={isBookmarked}
                            title={
                                isBookmarked
                                    ? "Remove bookmark"
                                    : "Bookmark"
                            }
                            className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted ${isBookmarked
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                        >
                            <Bookmark
                                className={`size-4 ${isBookmarked ? "fill-current" : ""
                                    }`}
                            />
                        </button>

                        {/* Problem resources */}
                        <details className="group relative">
                            <summary
                                aria-label="Problem resources"
                                title="Problem resources"
                                className="inline-flex size-8 cursor-pointer list-none items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
                            >
                                <ExternalLink className="size-4" />
                            </summary>

                            <div className="absolute right-0 top-full z-[60] mt-2 w-56 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg">
                                <div className="px-2.5 py-2">
                                    <p className="text-xs font-semibold">
                                        Problem Resources
                                    </p>

                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        Learning materials
                                    </p>
                                </div>

                                <div className="my-1 h-px bg-border" />

                                {resources.length > 0 ? (
                                    resources.map((resource) => (
                                        <a
                                            key={resource.label}
                                            href={resource.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs transition-colors hover:bg-muted"
                                        >
                                            {resource.label}

                                            <ExternalLink className="size-3.5 text-muted-foreground" />
                                        </a>
                                    ))
                                ) : (
                                    <p className="px-2.5 py-3 text-xs text-muted-foreground">
                                        No resources available.
                                    </p>
                                )}
                            </div>
                        </details>

                        {/* Keyboard shortcuts */}
                        <button
                            type="button"
                            onClick={() => setShortcutsOpen(true)}
                            aria-label="Keyboard shortcuts"
                            title="Keyboard shortcuts (Ctrl + Shift + /)"
                            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <Keyboard className="size-4" />
                        </button>

                        {/* Theme */}
                        <button
                            type="button"
                            onClick={toggleTheme}
                            disabled={!mounted}
                            aria-label="Toggle theme"
                            title="Toggle theme"
                            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                        >
                            {mounted && resolvedTheme === "dark" ? (
                                <Sun className="size-4" />
                            ) : (
                                <Moon className="size-4" />
                            )}
                        </button>

                        {/* Fullscreen */}
                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            aria-label={
                                isFullscreen
                                    ? "Exit fullscreen"
                                    : "Enter fullscreen"
                            }
                            title={
                                isFullscreen
                                    ? "Exit fullscreen"
                                    : "Fullscreen"
                            }
                            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            {isFullscreen ? (
                                <Minimize2 className="size-4" />
                            ) : (
                                <Maximize2 className="size-4" />
                            )}
                        </button>
                    </div>
                </div>
            </header>

            {/* Keyboard shortcuts dialog */}
            {shortcutsOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShortcutsOpen(false);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="workspace-shortcuts-title"
                        className="w-full max-w-md rounded-xl border border-border bg-background p-4 shadow-xl sm:p-5"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2
                                    id="workspace-shortcuts-title"
                                    className="text-sm font-semibold"
                                >
                                    Keyboard shortcuts
                                </h2>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Work faster in Arcanum.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShortcutsOpen(false)}
                                aria-label="Close shortcuts"
                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            {SHORTCUTS.map(({ label, keys }) => (
                                <div
                                    key={label}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span className="text-xs text-muted-foreground">
                                        {label}
                                    </span>

                                    <span className="flex items-center gap-1">
                                        {keys.map((key) => (
                                            <ShortcutKey key={key}>
                                                {key}
                                            </ShortcutKey>
                                        ))}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 border-t border-border pt-3 text-[11px] text-muted-foreground">
                            Keyboard shortcuts are active throughout the workspace.
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}