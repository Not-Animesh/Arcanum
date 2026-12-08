/* ============================================================
   ARCANUM — SHARED LEARNING PROBLEM TYPES
   File: src/data/learning/types/problem-types.ts

   Supported subjects:
   - DSA
   - DBMS
   - Computer Networks
   - OOPS
   - Operating Systems
   ============================================================ */

/* ============================================================
   1. SUBJECTS & COMMON ENUMS
   ============================================================ */

export type SubjectId =
  | "dsa"
  | "dbms"
  | "computer-networks"
  | "oops"
  | "operating-systems";

export type Difficulty = "Easy" | "Medium" | "Hard";

export type QuestionType =
  | "coding"
  | "mcq"
  | "multiple-select"
  | "short-answer"
  | "descriptive"
  | "numerical"
  | "true-false";

export type ExecutionMode =
  | "function"
  | "stdin-stdout"
  | "sql-script"
  | "quiz"
  | "manual";

export type SourceType =
  | "independent"
  | "takeuforward"
  | "leetcode"
  | "geeksforgeeks"
  | "arcanum"
  | "other";

export type ValidationStatus = "unverified" | "verified" | "original";

export type SupportedLanguage =
  | "python"
  | "javascript"
  | "typescript"
  | "java"
  | "cpp"
  | "c"
  | "sql";

export type SQLDialect =
  | "mysql"
  | "postgresql"
  | "sqlite"
  | "mssql"
  | "oracle"
  | "generic";

/* ============================================================
   2. COMMON SOURCE & METADATA TYPES
   ============================================================ */

export interface ProblemSource {
  type: SourceType;
  url: string | null;
  verification: ValidationStatus;
  checkedOn: string | null;
  note?: string;
}

export interface ProblemMetadata {
  id: string;
  order: number;
  title: string;
  slug: string;

  moduleId: string;
  moduleTitle: string;

  topicId: string;
  topicTitle: string;

  questionType: QuestionType;
  difficulty: Difficulty;
  difficultySource?: string;

  platform?: string;
  url?: string | null;
  altUrls?: string[];
  article?: string | null;
  video?: string | null;

  premium?: boolean;
  duration?: string;

  tags?: string[];
  learningObjectives?: string[];
}

/* ============================================================
   3. MODULE & TOPIC TYPES
   ============================================================ */

export interface LearningModule {
  id: string;
  order?: number;
  title: string;
  description?: string;
  duration?: string;

  topicIds: string[];
  questionIds: string[];

  questionCount: number;
  codingQuestionCount?: number;
  conceptualQuestionCount?: number;
}

export interface LearningTopic {
  id: string;
  moduleId: string;
  order?: number;
  title: string;
  description?: string;
  duration?: string;

  questionIds: string[];
}

/* ============================================================
   4. COMMON EXAMPLE & CONTENT TYPES
   ============================================================ */

export interface ProblemExample {
  input?: string;
  output?: string;
  expectedOutput?: unknown;
  explanation?: string;
  description?: string;
}

export interface ProblemComplexity {
  time: string;
  space: string;
}

export interface ProblemSignature {
  kind: "function" | "sql-script" | "stdin-stdout" | "manual";
  name: string;
  params?: Array<{
    name: string;
    type: string;
  }>;
  returns?: string;
}

export interface ProblemContentBase {
  status: "draft" | "complete";

  source: ProblemSource;
  sourceMatch?: string;

  executionMode: ExecutionMode;

  statement: string;
  problemDescription?: string;

  inputFormat?: string;
  outputFormat?: string;

  examples?: ProblemExample[];
  constraints?: string[];
  hints?: string[];

  topics?: string[];
  complexity?: ProblemComplexity;

  signature?: ProblemSignature;
}

/* ============================================================
   5. PROGRAMMING / DSA TYPES
   ============================================================ */

export type LanguageCode = Partial<Record<SupportedLanguage, string>>;

export interface LanguageDriver {
  kind: "function" | "class-method" | "stdin-stdout";
  functionName?: string;
  className?: string;
  methodName?: string;
}

export type LanguageDrivers = Partial<
  Record<SupportedLanguage, LanguageDriver>
>;

export interface ProgrammingExecution {
  engine?: string;
  version?: string;

  mode?: "function" | "stdin-stdout";

  inputParser?: string;
  outputSerializer?: string;

  entryPoint?: string;
  drivers?: LanguageDrivers;
}

export interface ProgrammingProblemContent extends ProblemContentBase {
  executionMode: "function" | "stdin-stdout";

  signatures?: LanguageCode;

  execution?: ProgrammingExecution;

  starterCode: LanguageCode;

  comparator?: string;

  samples?: Array<{
    id: string;
    input: string;
    expectedOutput: string;
    origin?: string;
    validatedBy?: string;
  }>;
}

export interface ProgrammingSolution {
  code: string;
  validated: boolean;
}

export type ProgrammingSolutions = Partial<
  Record<SupportedLanguage, ProgrammingSolution>
>;

/* ============================================================
   6. DATABASE / SQL TYPES
   ============================================================ */

export type SQLDataType =
  | "INT"
  | "INTEGER"
  | "BIGINT"
  | "SMALLINT"
  | "VARCHAR"
  | "CHAR"
  | "TEXT"
  | "DECIMAL"
  | "FLOAT"
  | "DOUBLE"
  | "DATE"
  | "TIME"
  | "DATETIME"
  | "TIMESTAMP"
  | "BOOLEAN"
  | "JSON"
  | "BLOB"
  | string;

export interface SQLColumn {
  name: string;
  type: SQLDataType;

  nullable?: boolean;
  primaryKey?: boolean;
  unique?: boolean;
  autoIncrement?: boolean;

  default?: string | number | boolean | null;

  references?: {
    table: string;
    column: string;
  };
}

export interface SQLTable {
  name: string;
  columns: SQLColumn[];
  rows?: unknown[][];
}

export interface SQLDatabaseSchema {
  tables: SQLTable[];
  note?: string;
}

export interface SQLProvidedData {
  table?: string;
  columns?: string[];
  rows?: unknown[][];

  departments?: unknown[][];
  employees?: unknown[][];
}

export interface SQLRequirement {
  id: string;
  description: string;
}

export type SQLAssertion =
  | {
      type: "table-exists";
      table: string;
    }
  | {
      type: "view-exists";
      view: string;
    }
  | {
      type: "column-exists";
      table: string;
      column: string;
    }
  | {
      type: "primary-key";
      table: string;
      columns: string[];
    }
  | {
      type: "foreign-key";
      table: string;
      columns: string[];
      referencedTable: string;
      referencedColumns: string[];
    }
  | {
      type: "unique-constraint";
      table: string;
      columns: string[];
    }
  | {
      type: "not-null";
      table: string;
      column: string;
    }
  | {
      type: "row-count";
      table: string;
      expected: number;
    }
  | {
      type: "view-columns";
      view: string;
      expectedColumns: string[];
      exact?: boolean;
    }
  | {
      type: "view-does-not-expose-column";
      view: string;
      column: string;
    }
  | {
      type: "query-result";
      query: string;
      expectedRows: unknown[][];
    };

export interface SQLResultSet {
  required: boolean;

  columnOrder?: string[];

  sortBy?: Array<{
    column: string;
    direction: "ASC" | "DESC";
  }>;

  expectedRows?: unknown[][];
}

export interface SQLExecution {
  engine: "mysql" | "postgresql" | "sqlite" | "mssql" | "oracle";
  version?: string;

  mode: "isolated-database";

  inputParser: "sql-script";
  outputSerializer: "result-set-json";

  allowMultipleStatements: boolean;

  setupSql?: string[];

  entryPoint: "submitted-sql";

  validationMode:
    | "database-state-and-result-set"
    | "result-set-only"
    | "database-state-only";

  resultSet?: SQLResultSet;

  schemaAssertions?: SQLAssertion[];
}

export interface SQLProblemContent extends ProblemContentBase {
  executionMode: "sql-script";

  dialect: SQLDialect;
  dialectVersion?: string;

  databaseSchema?: SQLDatabaseSchema;
  providedData?: SQLProvidedData;

  requirements?: SQLRequirement[];

  execution: SQLExecution;

  starterCode: {
    sql: string;
  };

  comparator: "sql-result-and-schema" | "sql-result" | "sql-schema" | string;

  samples?: Array<{
    id: string;
    input: string;
    expectedOutput: unknown;
    origin?: string;
    validatedBy?: string;
  }>;
}

export interface SQLSolution {
  code: string;
  validated: boolean;
}

/* ============================================================
   7. MCQ / CONCEPTUAL QUESTION TYPES
   ============================================================ */

export interface MCQOption {
  id: string;
  text: string;
}

export interface MCQProblemContent extends ProblemContentBase {
  executionMode: "quiz";

  questionFormat: "single-choice" | "multiple-select" | "true-false";

  options: MCQOption[];

  correctOption?: string;
  correctOptions?: string[];

  explanation: string;

  optionExplanations?: Record<string, string>;
}

export interface MCQAnswer {
  correctOption?: string;
  correctOptions?: string[];
  validated: boolean;
}

/* ============================================================
   8. OTHER QUESTION TYPES
   ============================================================ */

export interface ManualProblemContent extends ProblemContentBase {
  executionMode: "manual" | "quiz";
  expectedAnswer?: string;
  explanation?: string;
  evaluationCriteria?: string[];
}

export type LearningProblemContent =
  | ProgrammingProblemContent
  | SQLProblemContent
  | MCQProblemContent
  | ManualProblemContent;

/* ============================================================
   9. HIDDEN TESTS & PRIVATE SOLUTIONS
   ============================================================ */

export interface ProgrammingHiddenTest {
  id: string;
  input: string;
  expectedOutput: string;
  category: string;
  validated: boolean;
}

export interface SQLHiddenTest {
  id: string;
  category: string;
  description: string;
  assertions: SQLAssertion[];
  validated: boolean;
}

export interface MCQPrivateAnswer {
  correctOption?: string;
  correctOptions?: string[];
  validated: boolean;
}

export interface ProgrammingPrivateData {
  hiddenTests: ProgrammingHiddenTest[];
  solutions: ProgrammingSolutions;
}

export interface SQLPrivateData {
  hiddenTests: SQLHiddenTest[];
  solutions: {
    sql: SQLSolution;
  };
}

export interface MCQPrivateData {
  answer: MCQPrivateAnswer;
}

export type ProblemPrivateData =
  | ProgrammingPrivateData
  | SQLPrivateData
  | MCQPrivateData;

/* ============================================================
   10. COMPLETE SUBJECT PROBLEM TYPES
   ============================================================ */

export interface ProgrammingProblem extends ProblemMetadata {
  questionType: "coding";
  content: ProgrammingProblemContent;
  private: ProgrammingPrivateData;
}

export interface SQLProblem extends ProblemMetadata {
  questionType: "coding";
  content: SQLProblemContent;
  private: SQLPrivateData;
}

export interface MCQProblem extends ProblemMetadata {
  questionType: "mcq";
  content: MCQProblemContent;
  private: MCQPrivateData;
}

export interface ManualProblem extends ProblemMetadata {
  questionType:
    | "short-answer"
    | "descriptive"
    | "numerical"
    | "true-false"
    | "multiple-select";

  content: ManualProblemContent;
  private?: Record<string, unknown>;
}

export type LearningProblem =
  | ProgrammingProblem
  | SQLProblem
  | MCQProblem
  | ManualProblem;

export type SubjectProblem = LearningProblem;

/* ============================================================
   11. SUBJECT SHEET TYPES
   ============================================================ */

export interface SubjectMeta {
  id: SubjectId;
  schemaVersion: number;
  title: string;
  subject?: SubjectId;

  description?: string;
  generated?: string;
  status?: "draft" | "active" | "archived";

  questionCount: number;
  moduleCount: number;
  topicCount: number;

  questionTypes?: QuestionType[];

  supportedLanguages?: SupportedLanguage[];
  defaultLanguage?: SupportedLanguage;

  sql?: {
    dialect: SQLDialect;
    version?: string;
    executionMode?: string;

    allowMultipleStatements?: boolean;
    resetDatabaseBeforeEachTest?: boolean;

    allowDdl?: boolean;
    allowDml?: boolean;
    allowDql?: boolean;
    allowDcl?: boolean;
    allowTcl?: boolean;

    defaultCharacterSet?: string;
    defaultCollation?: string;
  };

  modules?: string[];
  sources?: Record<string, string>;

  source?: {
    type: SourceType;
    note?: string;
  };
}

export interface SubjectSheet {
  meta: SubjectMeta;

  modules: LearningModule[];
  topics: LearningTopic[];

  problems: SubjectProblem[];
}

/* ============================================================
   12. SUBJECT-SPECIFIC SHEET TYPES
   ============================================================ */

export interface DSASheet extends SubjectSheet {
  meta: SubjectMeta & {
    id: "dsa";
  };

  problems: ProgrammingProblem[];
}

export interface DBMSSheet {
  meta: Omit<SubjectMeta, "id" | "supportedLanguages" | "defaultLanguage"> & {
    id: "dbms";
    supportedLanguages: ["sql"];
    defaultLanguage: "sql";
  };

  modules: LearningModule[];
  topics: LearningTopic[];

  problems: (SQLProblem | MCQProblem)[];
}

export interface ComputerNetworksSheet extends SubjectSheet {
  meta: SubjectMeta & {
    id: "computer-networks";
  };
}

export interface OOPSSheet extends SubjectSheet {
  meta: SubjectMeta & {
    id: "oops";
  };
}

export interface OperatingSystemsSheet extends SubjectSheet {
  meta: SubjectMeta & {
    id: "operating-systems";
  };
}

/* ============================================================
   13. SHARED SUBJECT DATA REGISTRY
   ============================================================ */

export interface SubjectDataRegistry {
  dsa: DSASheet;
  dbms: DBMSSheet;
  "computer-networks": ComputerNetworksSheet;
  oops: OOPSSheet;
  "operating-systems": OperatingSystemsSheet;
}

/* ============================================================
   14. PRACTICE PAGE / UI TYPES
   ============================================================ */

export interface ProblemProgress {
  problemId: string;
  completed: boolean;
  saved: boolean;
  completedAt?: string | null;
}

export interface PracticeFilters {
  subject: SubjectId | "all";
  moduleId?: string;
  topicId?: string;
  difficulty?: Difficulty | "all";
  questionType?: QuestionType | "all";
  search?: string;
}

export interface PracticeStats {
  total: number;
  completed: number;
  saved: number;

  easy?: number;
  medium?: number;
  hard?: number;

  coding?: number;
  conceptual?: number;
}

export interface ProblemDisplayData {
  id: string;
  title: string;
  slug: string;

  subject: SubjectId;

  difficulty: Difficulty;
  questionType: QuestionType;

  moduleTitle: string;
  topicTitle: string;

  duration?: string;
  tags?: string[];

  completed?: boolean;
  saved?: boolean;
}
