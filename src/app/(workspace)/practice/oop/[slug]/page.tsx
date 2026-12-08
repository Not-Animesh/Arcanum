import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { CodingWorkspace } from "@/features/practice/components/workspace/coding-workspace";
import type { ProgrammingLanguage } from "@/features/practice/components/workspace/code-editor";
import { getOOPWorkspaceNeighbours } from "@/features/practice/lib/sheets/server";

interface OOPPracticeProblemPageProps {
  params: Promise<{
    slug: string;
  }>;
}

function toDifficulty(value: string): "Easy" | "Medium" | "Hard" | undefined {
  return value === "Easy" || value === "Medium" || value === "Hard"
    ? value
    : undefined;
}

function toProgrammingLanguage(value: string): ProgrammingLanguage | undefined {
  return value === "cpp" ||
    value === "java" ||
    value === "python" ||
    value === "javascript" ||
    value === "typescript"
    ? value
    : undefined;
}

export async function generateMetadata({
  params,
}: OOPPracticeProblemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = getOOPWorkspaceNeighbours(slug);

  if (!result) {
    return { title: "Problem Not Found | Arcanum" };
  }

  return {
    title: `${result.problem.title} | Arcanum Practice`,
    description: `Practice ${result.problem.title} on Arcanum.`,
  };
}

async function OOPPracticeProblemContent({
  params,
}: OOPPracticeProblemPageProps) {
  const { slug } = await params;
  const neighbours = getOOPWorkspaceNeighbours(slug);

  if (!neighbours) notFound();

  const { problem, previous, next, total } = neighbours;
  const content = problem.content;

  const description = [content.statement, ...(content.problemDescription ?? [])]
    .filter(Boolean)
    .join("\n\n");

  const examples = (content.examples ?? []).map((example) => ({
    input: example.input,
    output: example.output,
    explanation: example.explanation,
  }));

  const testCases = (content.samples ?? []).map((sample, index) => ({
    id: sample.id ?? `sample-${index + 1}`,
    input: sample.input,
    expectedOutput: sample.expectedOutput,
  }));

  const starterCode = Object.fromEntries(
    Object.entries(content.starterCode ?? {}).filter(
      ([language, code]) =>
        toProgrammingLanguage(language) !== undefined &&
        typeof code === "string",
    ),
  ) as Partial<Record<ProgrammingLanguage, string>>;

  return (
    <CodingWorkspace
      key={problem.id}
      sheetId="oop"
      problemId={problem.id}
      problemNumber={problem.order}
      totalProblems={total}
      title={problem.title}
      difficulty={toDifficulty(problem.difficulty)}
      description={description}
      examples={examples}
      constraints={content.constraints}
      hints={content.hints}
      details={{
        moduleTitle: problem.moduleTitle,
        topicTitle: problem.topicTitle,
        inputFormat: content.inputFormat,
        outputFormat: content.outputFormat,
        topics: content.topics?.length ? content.topics : problem.tags,
        status: "complete",
      }}
      starterCode={starterCode}
      testCases={testCases}
      previousHref={previous ? `/practice/oop/${previous.slug}` : undefined}
      nextHref={next ? `/practice/oop/${next.slug}` : undefined}
    />
  );
}

function WorkspaceLoading() {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading OOP workspace...
      </div>
    </div>
  );
}

export default function OOPPracticeProblemPage({
  params,
}: OOPPracticeProblemPageProps) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <OOPPracticeProblemContent params={params} />
    </Suspense>
  );
}
