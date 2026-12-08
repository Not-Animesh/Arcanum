/* ============================================================
   ARCANUM — DBMS PROBLEM DATA
   File: src/data/learning/subjects/dbms-problems.ts

   Responsibilities:
   - Load DBMS question data from dbms.json
   - Provide typed access to DBMS modules and topics
   - Provide problem lookup helpers
   - Separate SQL coding questions from conceptual questions
   ============================================================ */

import dbmsSheetJson from "../sheets/dbms.json";

import type {
  DBMSSheet,
  SQLProblem,
  MCQProblem,
  SubjectMeta,
  LearningModule,
  LearningTopic,
} from "../types/problem-types";

/* ============================================================
   1. DBMS SHEET
   ============================================================ */

// The JSON file is the source of truth for DBMS content.
// The assertion bridges TypeScript's imported JSON type
// with the shared DBMS sheet interface.

export const DBMS_SHEET = dbmsSheetJson as unknown as DBMSSheet;

/* ============================================================
   2. SUBJECT METADATA
   ============================================================ */

export const DBMS_META = DBMS_SHEET.meta;

export const DBMS_SUBJECT_ID = "dbms" as const;

export const DBMS_SUPPORTED_LANGUAGES = ["sql"] as const;

export const DBMS_DEFAULT_LANGUAGE = "sql" as const;

/* ============================================================
   3. MODULES & TOPICS
   ============================================================ */

export const DBMS_MODULES: LearningModule[] = DBMS_SHEET.modules;

export const DBMS_TOPICS: LearningTopic[] = DBMS_SHEET.topics;

/* ============================================================
   4. ALL DBMS PROBLEMS
   ============================================================ */

export const DBMS_PROBLEMS = DBMS_SHEET.problems;

/* ============================================================
   5. QUESTION TYPE FILTERS
   ============================================================ */

export const DBMS_SQL_PROBLEMS: SQLProblem[] = DBMS_PROBLEMS.filter(
  (problem): problem is SQLProblem => problem.questionType === "coding",
);

export const DBMS_MCQ_PROBLEMS: MCQProblem[] = DBMS_PROBLEMS.filter(
  (problem): problem is MCQProblem => problem.questionType === "mcq",
);

/* ============================================================
   6. GENERAL LOOKUP HELPERS
   ============================================================ */

/**
 * Returns all DBMS problems.
 */
export function getDBMSProblems() {
  return DBMS_PROBLEMS;
}

/**
 * Finds a DBMS problem using its unique ID.
 */
export function getDBMSProblemById(id: string) {
  return DBMS_PROBLEMS.find((problem) => problem.id === id);
}

/**
 * Finds a DBMS problem using its URL slug.
 */
export function getDBMSProblemBySlug(slug: string) {
  return DBMS_PROBLEMS.find((problem) => problem.slug === slug);
}

/**
 * Returns all problems belonging to a module.
 */
export function getDBMSProblemsByModule(moduleId: string) {
  return DBMS_PROBLEMS.filter((problem) => problem.moduleId === moduleId);
}

/**
 * Returns all problems belonging to a topic.
 */
export function getDBMSProblemsByTopic(topicId: string) {
  return DBMS_PROBLEMS.filter((problem) => problem.topicId === topicId);
}

/* ============================================================
   7. QUESTION TYPE HELPERS
   ============================================================ */

/**
 * Returns all executable SQL questions.
 */
export function getDBMSSQLProblems() {
  return DBMS_SQL_PROBLEMS;
}

/**
 * Returns all conceptual MCQs.
 */
export function getDBMSMCQProblems() {
  return DBMS_MCQ_PROBLEMS;
}

/**
 * Finds an SQL coding problem by ID.
 */
export function getDBMSSQLProblemById(id: string): SQLProblem | undefined {
  return DBMS_SQL_PROBLEMS.find((problem) => problem.id === id);
}

/**
 * Finds an MCQ by ID.
 */
export function getDBMSMCQById(id: string): MCQProblem | undefined {
  return DBMS_MCQ_PROBLEMS.find((problem) => problem.id === id);
}

/* ============================================================
   8. MODULE & TOPIC LOOKUP HELPERS
   ============================================================ */

/**
 * Finds a module by ID.
 */
export function getDBMSModuleById(id: string) {
  return DBMS_MODULES.find((module) => module.id === id);
}

/**
 * Finds a topic by ID.
 */
export function getDBMSTopicById(id: string) {
  return DBMS_TOPICS.find((topic) => topic.id === id);
}

/**
 * Returns topics belonging to a module.
 */
export function getDBMSTopicsByModule(moduleId: string) {
  return DBMS_TOPICS.filter((topic) => topic.moduleId === moduleId);
}

/* ============================================================
   9. STATISTICS
   ============================================================ */

export function getDBMSStats() {
  const total = DBMS_PROBLEMS.length;
  const coding = DBMS_SQL_PROBLEMS.length;
  const conceptual = DBMS_MCQ_PROBLEMS.length;

  const easy = DBMS_PROBLEMS.filter(
    (problem) => problem.difficulty === "Easy",
  ).length;

  const medium = DBMS_PROBLEMS.filter(
    (problem) => problem.difficulty === "Medium",
  ).length;

  const hard = DBMS_PROBLEMS.filter(
    (problem) => problem.difficulty === "Hard",
  ).length;

  return {
    total,
    coding,
    conceptual,
    easy,
    medium,
    hard,
    moduleCount: DBMS_MODULES.length,
    topicCount: DBMS_TOPICS.length,
  };
}

/* ============================================================
   10. VALIDATION HELPERS
   ============================================================ */

/**
 * Checks whether an ID belongs to a DBMS problem.
 */
export function isDBMSProblemId(id: string): boolean {
  return DBMS_PROBLEMS.some((problem) => problem.id === id);
}

/**
 * Checks whether a problem is an executable SQL question.
 */
export function isDBMSSQLProblem(problemId: string): boolean {
  return DBMS_SQL_PROBLEMS.some((problem) => problem.id === problemId);
}

/**
 * Checks whether a problem is a conceptual MCQ.
 */
export function isDBMSMCQ(problemId: string): boolean {
  return DBMS_MCQ_PROBLEMS.some((problem) => problem.id === problemId);
}

/* ============================================================
   11. DEFAULT EXPORT
   ============================================================ */

const dbmsData = {
  meta: DBMS_META,
  modules: DBMS_MODULES,
  topics: DBMS_TOPICS,
  problems: DBMS_PROBLEMS,

  sqlProblems: DBMS_SQL_PROBLEMS,
  mcqProblems: DBMS_MCQ_PROBLEMS,

  getProblemById: getDBMSProblemById,
  getProblemBySlug: getDBMSProblemBySlug,
  getProblemsByModule: getDBMSProblemsByModule,
  getProblemsByTopic: getDBMSProblemsByTopic,

  getStats: getDBMSStats,
};

export default dbmsData;
