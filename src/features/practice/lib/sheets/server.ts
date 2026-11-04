import "server-only";

/**
 * The ONLY module allowed to import a sheet JSON file.
 * `server-only` makes the build fail if a client component imports this,
 * which is what keeps hidden tests and reference solutions off the client.
 *
 * Adding a new sheet = add src/data/learning/sheets/<id>.json + one line below.
 */
import dsaA2z from "@/data/learning/sheets/dsa-a2z.json";

import type {
    ProblemPrivate,
    PublicSheetProblem,
    SheetFile,
    SheetMeta,
    SheetProblem,
} from "../../types/sheet";

const REGISTRY: Record<string, unknown> = {
    "dsa-a2z": dsaA2z,
};

interface LoadedSheet {
    file: SheetFile;
    problems: SheetProblem[]; // sorted by order
    bySlug: Map<string, SheetProblem>;
    byId: Map<string, SheetProblem>;
}

const cache = new Map<string, LoadedSheet>();

function load(sheetId: string): LoadedSheet {
    const cached = cache.get(sheetId);
    if (cached) return cached;

    const raw = REGISTRY[sheetId];
    if (!raw) throw new Error(`Unknown sheet: ${sheetId}`);

    const file = raw as unknown as SheetFile;
    const problems = [...file.problems].sort((a, b) => a.order - b.order);

    const bySlug = new Map<string, SheetProblem>();
    const byId = new Map<string, SheetProblem>();
    for (const problem of problems) {
        // First entry wins; duplicates are reported by scripts/audit-dsa-a2z.ts
        if (!bySlug.has(problem.slug)) bySlug.set(problem.slug, problem);
        if (!byId.has(problem.id)) byId.set(problem.id, problem);
    }

    const loaded: LoadedSheet = { file, problems, bySlug, byId };
    cache.set(sheetId, loaded);
    return loaded;
}

function toPublic(problem: SheetProblem): PublicSheetProblem {
    const copy: Partial<SheetProblem> = { ...problem };
    delete copy.private;
    return copy as PublicSheetProblem;
}

export function listSheetIds(): string[] {
    return Object.keys(REGISTRY);
}

export function getSheetMeta(sheetId: string): SheetMeta {
    return load(sheetId).file.meta;
}

export function getPublicProblems(sheetId: string): PublicSheetProblem[] {
    return load(sheetId).problems.map(toPublic);
}

export function getPublicProblemBySlug(
    sheetId: string,
    slug: string,
): PublicSheetProblem | undefined {
    const sheet = load(sheetId);

    let found = sheet.bySlug.get(slug);
    if (!found) {
        try {
            found = sheet.bySlug.get(decodeURIComponent(slug));
        } catch {
            // malformed escape sequence: treat as not found
        }
    }

    return found ? toPublic(found) : undefined;
}

export interface WorkspaceNeighbours {
    problem: PublicSheetProblem;
    previous?: PublicSheetProblem;
    next?: PublicSheetProblem;
    total: number;
}

export function getWorkspaceNeighbours(
    sheetId: string,
    slug: string,
): WorkspaceNeighbours | undefined {
    const sheet = load(sheetId);
    const current = getPublicProblemBySlug(sheetId, slug);
    if (!current) return undefined;

    const index = sheet.problems.findIndex((item) => item.id === current.id);
    const previous = sheet.problems[index - 1];
    const next = sheet.problems[index + 1];

    return {
        problem: current,
        previous: previous ? toPublic(previous) : undefined,
        next: next ? toPublic(next) : undefined,
        total: sheet.problems.length,
    };
}

/**
 * For the judge route only (never call from a page/component that renders to
 * the client). Returns hidden tests and reference solutions.
 */
export function getPrivateProblemData(
    sheetId: string,
    problemId: string,
): ProblemPrivate | null {
    return load(sheetId).byId.get(problemId)?.private ?? null;
}
