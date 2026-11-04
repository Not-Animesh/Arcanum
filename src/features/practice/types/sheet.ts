/**
 * Arcanum coding-sheet schema.
 *
 * ONE SHEET = ONE JSON FILE: src/data/learning/sheets/<sheet-id>.json
 *
 * The JSON is the authoring source of truth. Fields under `private` (hidden
 * tests, reference solutions) must NEVER reach a client bundle: the sheet JSON
 * may only be imported from `lib/sheets/server.ts`, which is `server-only` and
 * strips `private` before returning anything.
 */

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** Keep in sync with ProgrammingLanguage in components/workspace/code-editor.tsx */
export const SHEET_LANGUAGES = [
    "python",
    "javascript",
    "typescript",
    "java",
    "cpp",
] as const;

export type SheetLanguage = (typeof SHEET_LANGUAGES)[number];

export type SheetPlatform = "takeuforward" | "leetcode" | "gfg";

export type SheetTier = "basic" | "core" | "pro" | null;

/** "" = difficulty could not be verified (shown as "Unrated" in the UI). */
export type SheetDifficulty = "Easy" | "Medium" | "Hard" | "";

export interface SheetAlternativeUrl {
    platform: SheetPlatform;
    url: string;
}

// ---------------------------------------------------------------------------
// Sheet-level structure
// ---------------------------------------------------------------------------

export interface SheetStep {
    n: number;
    title: string;
    count: number;
}

export interface SheetModule {
    id: string; // e.g. "dsa-m3"
    title: string;
    step: number;
}

export interface SheetTopic {
    id: string; // e.g. "dsa-3-2"
    moduleId: string;
    title: string;
}

export interface SheetMeta {
    id: string;
    schemaVersion: number;
    title: string;
    problemCount: number;
    stepCount: number;
    generated: string;
    source: string;
    steps: SheetStep[];
    platforms: Record<SheetPlatform, number>;
    withDifficulty: number;
    sources: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Execution model
// ---------------------------------------------------------------------------

/**
 * "function": student implements a function/class; Arcanum generates the driver.
 * "stdin":    student writes a full program that reads stdin and prints stdout.
 * "none":     conceptual / theory item with no judge (e.g. "Traversal Techniques").
 * null:       not decided yet (content still missing).
 */
export type ExecutionMode = "function" | "stdin" | "none" | null;

export type ScalarType = "int" | "long" | "double" | "bool" | "string" | "char";

export type ValueType =
    | ScalarType
    | `${ScalarType}[]`
    | `${ScalarType}[][]`
    | "ListNode"
    | "DoublyListNode"
    | "TreeNode"
    | "void";

/** How the judge compares the student's output with the expected output. */
export type Comparator =
    | "exact" // whitespace-normalised exact match
    | "exact-lines" // exact, preserving blank lines (pattern printing)
    | "unordered" // same elements, any order
    | "unordered-nested" // nested lists, order ignored at every level
    | "float-tolerance"; // numeric within epsilon

export interface FunctionSpec {
    kind: "function";
    name: string;
    params: { name: string; type: ValueType }[];
    returns: ValueType;
    /** Name of the parameter that is mutated in place and judged (e.g. sort-in-place). */
    judgesParam?: string;
}

export interface ClassSpec {
    kind: "class";
    className: string;
    constructorParams: { name: string; type: ValueType }[];
    methods: {
        name: string;
        params: { name: string; type: ValueType }[];
        returns: ValueType;
    }[];
}

export type SignatureSpec = FunctionSpec | ClassSpec;

// ---------------------------------------------------------------------------
// Problem content
// ---------------------------------------------------------------------------

export type ContentStatus = "complete" | "partial" | "unverified" | "missing";

/**
 * exact       - catalogue URL is the same problem as the sheet entry
 * approximate - same idea, different wording/constraints (content is rewritten)
 * suspect     - URL probably points at a different problem; needs correcting
 * mismatch    - confirmed different problem
 * unknown     - not checked yet
 */
export type SourceMatch =
    | "exact"
    | "approximate"
    | "suspect"
    | "mismatch"
    | "unknown";

export interface ContentSource {
    /** original = written from the sheet's own platform page;
     *  alternative = written from another reliable source;
     *  independent = written by Arcanum (premium/unavailable originals). */
    type: "original" | "alternative" | "independent";
    url: string;
    verification: "verified" | "unverified" | "unavailable";
    checkedOn: string | null; // ISO date
    note?: string;
}

export interface ProblemExample {
    input: string;
    output: string;
    explanation?: string;
}

export interface SheetTestCase {
    id: string;
    /** function mode: token stream (see driver spec); stdin mode: raw stdin. */
    input: string;
    expectedOutput: string;
    /** official-sample = copied from the original problem; independent = Arcanum-made. */
    origin: "official-sample" | "independent";
    /** How expectedOutput was obtained. */
    validatedBy: "original-source" | "reference-solution" | "manual";
}

export interface ProblemContent {
    status: ContentStatus;
    source: ContentSource;
    sourceMatch: SourceMatch;
    executionMode: ExecutionMode;

    statement: string | null;
    inputFormat?: string;
    outputFormat?: string;
    examples: ProblemExample[];
    constraints: string[];
    complexity: { time: string; space: string } | null;
    hints: string[];
    topics: string[];

    signature?: SignatureSpec;
    /** Human-readable signature shown to the student, per language. */
    signatures?: Partial<Record<SheetLanguage, string>>;
    starterCode?: Partial<Record<SheetLanguage, string>>;
    comparator?: Comparator;

    /** Visible sample tests (public). */
    samples: SheetTestCase[];
}

/** SERVER ONLY. Never serialise to the client. */
export interface ProblemPrivate {
    hiddenTests: SheetTestCase[];
    solutions: Partial<Record<SheetLanguage, string>>;
}

// ---------------------------------------------------------------------------
// Problem entry
// ---------------------------------------------------------------------------

export interface SheetCatalogueFields {
    id: string;
    order: number;
    title: string;
    step: number;
    stepTitle: string;
    topic: string; // original sheet category label
    tier: SheetTier;
    difficulty: SheetDifficulty;
    difficultySource: string;
    platform: SheetPlatform;
    url: string;
    altUrls: SheetAlternativeUrl[];
    article: string | null;
    video: string | null;
    premium: boolean;
    duration: string;
    slug: string;
    lcSlug: string;

    // Arcanum curriculum mapping (merged from dsa-problems.ts)
    moduleId: string;
    moduleTitle: string;
    topicId: string;
    topicTitle: string;
    mappingConfidence: "High" | "Medium";
    mappingNote: string;
}

export interface SheetProblem extends SheetCatalogueFields {
    content: ProblemContent;
    private?: ProblemPrivate;
}

export type PublicSheetProblem = Omit<SheetProblem, "private">;

export interface SheetFile {
    meta: SheetMeta;
    modules: SheetModule[];
    topics: SheetTopic[];
    problems: SheetProblem[];
}
