/* ============================================================
   ARCANUM — LEARNING DATA REGISTRY
   File: src/data/learning/index.ts

   Responsibilities:
   - Centralize subject-wise learning data
   - Register individual subject loaders
   - Provide subject lookup helpers
   - Provide common problem lookup helpers
   - Provide subject statistics

   Subjects:
   - DSA
   - DBMS
   - Computer Networks
   - OOPS
   - Operating Systems
   ============================================================ */

import dbmsData from "./subjects/dbms-problems";

import type {
  SubjectId,
  SubjectProblem,
  SubjectMeta,
  LearningModule,
  LearningTopic,
  PracticeStats,
  SubjectDataRegistry,
} from "./types/problem-types";

/* ============================================================
   1. SUBJECT REGISTRY
   ============================================================ */

/**
 * Only subjects with completed data loaders are registered here.
 *
 * Add the remaining subjects when their individual
 * TypeScript loaders have been created.
 */

export const SUBJECT_REGISTRY = {
  dbms: dbmsData,
};

/* ============================================================
   2. AVAILABLE SUBJECTS
   ============================================================ */

export interface SubjectDefinition {
  id: SubjectId;
  title: string;
  description: string;
  dataAvailable: boolean;
}

export const SUBJECTS: SubjectDefinition[] = [
  {
    id: "dsa",
    title: "Data Structures & Algorithms",
    description: "Practice algorithms, data structures, and problem-solving.",
    dataAvailable: false,
  },
  {
    id: "dbms",
    title: "Database Management Systems",
    description: "Learn database concepts, relational models, and SQL.",
    dataAvailable: true,
  },
  {
    id: "computer-networks",
    title: "Computer Networks",
    description: "Study networking concepts, protocols, and communication.",
    dataAvailable: false,
  },
  {
    id: "oops",
    title: "Object-Oriented Programming",
    description: "Learn object-oriented concepts and programming principles.",
    dataAvailable: false,
  },
  {
    id: "operating-systems",
    title: "Operating Systems",
    description:
      "Study processes, memory management, scheduling, and operating system concepts.",
    dataAvailable: false,
  },
];

/* ============================================================
   3. SUBJECT AVAILABILITY
   ============================================================ */

/**
 * Returns all registered subject IDs.
 */
export function getAvailableSubjectIds(): SubjectId[] {
  return Object.keys(SUBJECT_REGISTRY) as SubjectId[];
}

/**
 * Checks whether a subject has a registered data loader.
 */
export function isSubjectAvailable(subjectId: SubjectId): boolean {
  return subjectId in SUBJECT_REGISTRY;
}

/**
 * Returns the subject definition.
 */
export function getSubjectDefinition(
  subjectId: SubjectId,
): SubjectDefinition | undefined {
  return SUBJECTS.find((subject) => subject.id === subjectId);
}

/* ============================================================
   4. SUBJECT DATA LOOKUP
   ============================================================ */

/**
 * Returns the registered data loader for a subject.
 */
export function getSubjectData(subjectId: SubjectId) {
  switch (subjectId) {
    case "dbms":
      return dbmsData;

    default:
      return undefined;
  }
}

/**
 * Returns subject metadata.
 */
export function getSubjectMeta(subjectId: SubjectId): SubjectMeta | undefined {
  return getSubjectData(subjectId)?.meta;
}

/**
 * Returns all modules for a subject.
 */
export function getSubjectModules(subjectId: SubjectId): LearningModule[] {
  return getSubjectData(subjectId)?.modules ?? [];
}

/**
 * Returns all topics for a subject.
 */
export function getSubjectTopics(subjectId: SubjectId): LearningTopic[] {
  return getSubjectData(subjectId)?.topics ?? [];
}

/**
 * Returns all problems for a subject.
 */
export function getSubjectProblems(subjectId: SubjectId): SubjectProblem[] {
  return getSubjectData(subjectId)?.problems ?? [];
}

/* ============================================================
   5. GENERAL PROBLEM LOOKUP
   ============================================================ */

/**
 * Finds a problem by its ID within a subject.
 */
export function getProblemById(subjectId: SubjectId, problemId: string) {
  return getSubjectProblems(subjectId).find(
    (problem) => problem.id === problemId,
  );
}

/**
 * Finds a problem by its slug within a subject.
 */
export function getProblemBySlug(subjectId: SubjectId, slug: string) {
  return getSubjectProblems(subjectId).find((problem) => problem.slug === slug);
}

/**
 * Finds a problem across all registered subjects.
 */
export function getProblemByIdAcrossSubjects(problemId: string) {
  for (const subjectId of getAvailableSubjectIds()) {
    const problem = getProblemById(subjectId, problemId);

    if (problem) {
      return {
        subjectId,
        problem,
      };
    }
  }

  return undefined;
}

/**
 * Finds a problem by slug across all registered subjects.
 */
export function getProblemBySlugAcrossSubjects(slug: string) {
  for (const subjectId of getAvailableSubjectIds()) {
    const problem = getProblemBySlug(subjectId, slug);

    if (problem) {
      return {
        subjectId,
        problem,
      };
    }
  }

  return undefined;
}

/* ============================================================
   6. MODULE & TOPIC FILTERING
   ============================================================ */

/**
 * Returns problems belonging to a specific module.
 */
export function getProblemsByModule(subjectId: SubjectId, moduleId: string) {
  return getSubjectProblems(subjectId).filter(
    (problem) => problem.moduleId === moduleId,
  );
}

/**
 * Returns problems belonging to a specific topic.
 */
export function getProblemsByTopic(subjectId: SubjectId, topicId: string) {
  return getSubjectProblems(subjectId).filter(
    (problem) => problem.topicId === topicId,
  );
}

/* ============================================================
   7. QUESTION TYPE FILTERING
   ============================================================ */

/**
 * Returns coding questions for a subject.
 */
export function getCodingProblems(subjectId: SubjectId) {
  return getSubjectProblems(subjectId).filter(
    (problem) => problem.questionType === "coding",
  );
}

/**
 * Returns conceptual MCQs for a subject.
 */
export function getMCQProblems(subjectId: SubjectId) {
  return getSubjectProblems(subjectId).filter(
    (problem) => problem.questionType === "mcq",
  );
}

/* ============================================================
   8. DIFFICULTY FILTERING
   ============================================================ */

export function getProblemsByDifficulty(
  subjectId: SubjectId,
  difficulty: "Easy" | "Medium" | "Hard",
) {
  return getSubjectProblems(subjectId).filter(
    (problem) => problem.difficulty === difficulty,
  );
}

/* ============================================================
   9. SUBJECT STATISTICS
   ============================================================ */

export function getSubjectStats(subjectId: SubjectId): PracticeStats {
  const problems = getSubjectProblems(subjectId);

  return {
    total: problems.length,

    completed: 0,
    saved: 0,

    easy: problems.filter((problem) => problem.difficulty === "Easy").length,

    medium: problems.filter((problem) => problem.difficulty === "Medium")
      .length,

    hard: problems.filter((problem) => problem.difficulty === "Hard").length,

    coding: problems.filter((problem) => problem.questionType === "coding")
      .length,

    conceptual: problems.filter((problem) => problem.questionType === "mcq")
      .length,
  };
}

/**
 * Returns combined statistics for all registered subjects.
 */
export function getAllSubjectStats() {
  return getAvailableSubjectIds().map((subjectId) => ({
    subjectId,
    definition: getSubjectDefinition(subjectId),
    stats: getSubjectStats(subjectId),
  }));
}

/* ============================================================
   10. PRACTICE PAGE DATA
   ============================================================ */

/**
 * Returns a normalized list of problems for the Practice page.
 */
export function getPracticeProblems(subjectId: SubjectId) {
  return getSubjectProblems(subjectId).map((problem) => ({
    id: problem.id,
    title: problem.title,
    slug: problem.slug,

    subject: subjectId,

    difficulty: problem.difficulty,
    questionType: problem.questionType,

    moduleTitle: problem.moduleTitle,
    topicTitle: problem.topicTitle,

    duration: problem.duration,
    tags: problem.tags ?? [],
  }));
}

/* ============================================================
   11. DEFAULT EXPORT
   ============================================================ */

const learningData = {
  subjects: SUBJECTS,
  registry: SUBJECT_REGISTRY,

  getAvailableSubjectIds,
  isSubjectAvailable,
  getSubjectDefinition,

  getSubjectData,
  getSubjectMeta,
  getSubjectModules,
  getSubjectTopics,
  getSubjectProblems,

  getProblemById,
  getProblemBySlug,
  getProblemByIdAcrossSubjects,
  getProblemBySlugAcrossSubjects,

  getProblemsByModule,
  getProblemsByTopic,

  getCodingProblems,
  getMCQProblems,
  getProblemsByDifficulty,

  getSubjectStats,
  getAllSubjectStats,

  getPracticeProblems,
};

export default learningData;
