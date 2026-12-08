import "server-only";

/**
 * The ONLY module allowed to import a sheet JSON file.
 *
 * DSA uses the existing SheetFile schema.
 * DBMS and OOP use their own schemas and separate public loaders.
 *
 * Hidden tests, reference solutions and answer keys must never
 * be returned to client components.
 */

import dsaA2z from "@/data/learning/sheets/dsa-a2z.json";
import dbmsSheetJson from "@/data/learning/sheets/dbms.json";
import oopSheetJson from "@/data/learning/sheets/oops.json";

import type {
  ProblemPrivate,
  PublicSheetProblem,
  SheetFile,
  SheetMeta,
  SheetProblem,
} from "../../types/sheet";

// ===========================================================================
// DSA SHEET REGISTRY
// ===========================================================================

const REGISTRY: Record<string, unknown> = {
  "dsa-a2z": dsaA2z,
};

interface LoadedSheet {
  file: SheetFile;
  problems: SheetProblem[];
  bySlug: Map<string, SheetProblem>;
  byId: Map<string, SheetProblem>;
}

const cache = new Map<string, LoadedSheet>();

function load(sheetId: string): LoadedSheet {
  const cached = cache.get(sheetId);
  if (cached) return cached;

  const raw = REGISTRY[sheetId];

  if (!raw) {
    throw new Error(`Unknown DSA sheet: ${sheetId}`);
  }

  const file = raw as SheetFile;
  const problems = [...file.problems].sort((a, b) => a.order - b.order);

  const bySlug = new Map<string, SheetProblem>();
  const byId = new Map<string, SheetProblem>();

  for (const problem of problems) {
    if (!bySlug.has(problem.slug)) bySlug.set(problem.slug, problem);
    if (!byId.has(problem.id)) byId.set(problem.id, problem);
  }

  const loaded: LoadedSheet = { file, problems, bySlug, byId };
  cache.set(sheetId, loaded);

  return loaded;
}

// ---------------------------------------------------------------------------
// DSA public data
// ---------------------------------------------------------------------------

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
      // Malformed escape sequence: treat as not found.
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
 * For the DSA judge route only.
 * Never return this data to client components.
 */
export function getPrivateProblemData(
  sheetId: string,
  problemId: string,
): ProblemPrivate | null {
  return load(sheetId).byId.get(problemId)?.private ?? null;
}

// ===========================================================================
// DBMS TYPES AND PUBLIC LISTING LOADER
// DBMS workspace integration is intentionally not implemented yet.
// ===========================================================================

export type DBMSQuestionType = "coding" | "mcq";

interface DBMSProblemRecord {
  id: string;
  order: number;
  title: string;
  slug: string;
  moduleId: string;
  moduleTitle: string;
  topicId: string;
  topicTitle: string;
  questionType: DBMSQuestionType;
  difficulty: string;
  platform: string;
  duration: string;
  tags: string[];
}

interface DBMSSheet {
  meta: {
    id: string;
    title: string;
    subject: string;
    questionCount: number;
  };
  problems: DBMSProblemRecord[];
}

export interface PublicDBMSPracticeProblem {
  id: string;
  order: number;
  slug: string;
  title: string;
  difficulty: string;
  category: "DBMS";
  moduleId: string;
  moduleTitle: string;
  topicId: string;
  topicTitle: string;
  questionType: DBMSQuestionType;
  platform: string;
  duration: string;
  tags: string[];
}

const dbmsSheet = dbmsSheetJson as unknown as DBMSSheet;

function toPublicDBMSProblem(
  problem: DBMSProblemRecord,
): PublicDBMSPracticeProblem {
  return {
    id: problem.id,
    order: problem.order,
    slug: problem.slug,
    title: problem.title,
    difficulty: problem.difficulty,
    category: "DBMS",
    moduleId: problem.moduleId,
    moduleTitle: problem.moduleTitle,
    topicId: problem.topicId,
    topicTitle: problem.topicTitle,
    questionType: problem.questionType,
    platform: problem.platform,
    duration: problem.duration,
    tags: [...problem.tags],
  };
}

export function getPublicDBMSProblems(): PublicDBMSPracticeProblem[] {
  return [...dbmsSheet.problems]
    .sort((a, b) => a.order - b.order)
    .map(toPublicDBMSProblem);
}

export function getPublicDBMSProblemBySlug(
  slug: string,
): PublicDBMSPracticeProblem | undefined {
  let decodedSlug = slug;

  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // Use original slug if decoding fails.
  }

  const problem = dbmsSheet.problems.find(
    (item) => item.slug === slug || item.slug === decodedSlug,
  );

  return problem ? toPublicDBMSProblem(problem) : undefined;
}

export function getDBMSSheetMeta() {
  return { ...dbmsSheet.meta };
}

// ===========================================================================
// OOP TYPES
// ===========================================================================

export type OOPQuestionType = "coding";

export type OOPProgrammingLanguage = "cpp" | "java" | "python" | "javascript";

interface OOPProblemExample {
  id?: string;
  input: string;
  output: string;
  explanation?: string;
}

interface OOPProblemSample {
  id?: string;
  input: string;
  expectedOutput: string;
}

interface OOPProblemContent {
  executionMode: "stdin-stdout";
  statement: string;
  problemDescription?: string[];
  inputFormat?: string;
  outputFormat?: string;
  examples?: OOPProblemExample[];
  constraints?: string[];
  hints?: string[];
  topics?: string[];
  signature?: Record<string, unknown>;
  starterCode?: Partial<Record<OOPProgrammingLanguage, string>>;
  samples?: OOPProblemSample[];
}

interface OOPProblemRecord {
  id: string;
  order: number;
  title: string;
  slug: string;
  moduleId: string;
  moduleTitle: string;
  topicId: string;
  topicTitle: string;
  questionType: OOPQuestionType;
  difficulty: string;
  platform: string;
  duration: string;
  tags: string[];
  content: OOPProblemContent;
  private?: Record<string, unknown>;
}

interface OOPSheet {
  meta: {
    id: string;
    title: string;
    subject: string;
    questionCount: number;
  };
  problems: OOPProblemRecord[];
}

/**
 * Public OOP listing model.
 * Deliberately excludes problem content, private solutions and hidden tests.
 */
export interface PublicOOPPracticeProblem {
  id: string;
  order: number;
  slug: string;
  title: string;
  difficulty: string;
  category: "OOP";
  moduleId: string;
  moduleTitle: string;
  topicId: string;
  topicTitle: string;
  questionType: OOPQuestionType;
  platform: string;
  duration: string;
  tags: string[];
}

/** Public OOP problem content safe to pass to the workspace UI. */
export interface PublicOOPWorkspaceProblem extends PublicOOPPracticeProblem {
  content: OOPProblemContent;
}

const oopSheet = oopSheetJson as unknown as OOPSheet;

function toPublicOOPProblem(
  problem: OOPProblemRecord,
): PublicOOPPracticeProblem {
  return {
    id: problem.id,
    order: problem.order,
    slug: problem.slug,
    title: problem.title,
    difficulty: problem.difficulty,
    category: "OOP",
    moduleId: problem.moduleId,
    moduleTitle: problem.moduleTitle,
    topicId: problem.topicId,
    topicTitle: problem.topicTitle,
    questionType: problem.questionType,
    platform: problem.platform,
    duration: problem.duration,
    tags: [...problem.tags],
  };
}

function toPublicOOPWorkspaceProblem(
  problem: OOPProblemRecord,
): PublicOOPWorkspaceProblem {
  return {
    ...toPublicOOPProblem(problem),
    content: {
      executionMode: problem.content.executionMode,
      statement: problem.content.statement,
      problemDescription: problem.content.problemDescription
        ? [...problem.content.problemDescription]
        : [],
      inputFormat: problem.content.inputFormat,
      outputFormat: problem.content.outputFormat,
      examples: problem.content.examples?.map((example) => ({
        id: example.id,
        input: example.input,
        output: example.output,
        explanation: example.explanation,
      })),
      constraints: problem.content.constraints
        ? [...problem.content.constraints]
        : [],
      hints: problem.content.hints ? [...problem.content.hints] : [],
      topics: problem.content.topics ? [...problem.content.topics] : [],
      signature: problem.content.signature
        ? { ...problem.content.signature }
        : undefined,
      starterCode: problem.content.starterCode
        ? { ...problem.content.starterCode }
        : {},
      samples: problem.content.samples?.map((sample) => ({
        id: sample.id,
        input: sample.input,
        expectedOutput: sample.expectedOutput,
      })),
    },
  };
}

export function getPublicOOPProblems(): PublicOOPPracticeProblem[] {
  return [...oopSheet.problems]
    .sort((a, b) => a.order - b.order)
    .map(toPublicOOPProblem);
}

export function getPublicOOPProblemBySlug(
  slug: string,
): PublicOOPPracticeProblem | undefined {
  let decodedSlug = slug;

  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // Use original slug if decoding fails.
  }

  const problem = oopSheet.problems.find(
    (item) => item.slug === slug || item.slug === decodedSlug,
  );

  return problem ? toPublicOOPProblem(problem) : undefined;
}

export function getPublicOOPWorkspaceProblemBySlug(
  slug: string,
): PublicOOPWorkspaceProblem | undefined {
  let decodedSlug = slug;

  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // Keep the original slug.
  }

  const problem = oopSheet.problems.find(
    (item) => item.slug === slug || item.slug === decodedSlug,
  );

  return problem ? toPublicOOPWorkspaceProblem(problem) : undefined;
}

export interface OOPWorkspaceNeighbours {
  problem: PublicOOPWorkspaceProblem;
  previous?: PublicOOPPracticeProblem;
  next?: PublicOOPPracticeProblem;
  total: number;
}

export function getOOPWorkspaceNeighbours(
  slug: string,
): OOPWorkspaceNeighbours | undefined {
  let decodedSlug = slug;

  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // Keep original slug.
  }

  const problems = [...oopSheet.problems].sort((a, b) => a.order - b.order);

  const index = problems.findIndex(
    (item) => item.slug === slug || item.slug === decodedSlug,
  );

  if (index < 0) return undefined;

  const current = problems[index];
  const previous = problems[index - 1];
  const next = problems[index + 1];

  return {
    problem: toPublicOOPWorkspaceProblem(current),
    previous: previous ? toPublicOOPProblem(previous) : undefined,
    next: next ? toPublicOOPProblem(next) : undefined,
    total: problems.length,
  };
}

/**
 * Returns private OOP judge data.
 * Server-side only. Never pass this object to client components.
 */
export function getPrivateOOPProblemData(
  problemId: string,
): Record<string, unknown> | null {
  const problem = oopSheet.problems.find((item) => item.id === problemId);
  return problem?.private ?? null;
}

export function getOOPSheetMeta() {
  return { ...oopSheet.meta };
}
