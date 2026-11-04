
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { CodingWorkspace } from "@/features/practice/components/workspace/coding-workspace";
import {
    getPublicProblemBySlug,
    getWorkspaceNeighbours,
} from "@/features/practice/lib/sheets/server";

const SHEET_ID = "dsa-a2z";

interface PracticeProblemPageProps {
    params: Promise<{
        slug: string;
    }>;
}

function toDifficulty(
    value: string,
): "Easy" | "Medium" | "Hard" | undefined {
    // Unverified difficulty is left undefined instead of defaulting to "Easy".
    return value === "Easy" || value === "Medium" || value === "Hard"
        ? value
        : undefined;
}

export async function generateMetadata({
    params,
}: PracticeProblemPageProps): Promise<Metadata> {
    const { slug } = await params;

    const problem = getPublicProblemBySlug(SHEET_ID, slug);

    if (!problem) {
        return {
            title: "Problem Not Found | Arcanum",
        };
    }

    return {
        title: `${problem.title} | Arcanum Practice`,
        description: `Practice ${problem.title} on Arcanum.`,
    };
}

async function PracticeProblemContent({
    params,
}: PracticeProblemPageProps) {
    const { slug } = await params;

    const neighbours = getWorkspaceNeighbours(SHEET_ID, slug);

    if (!neighbours) {
        notFound();
    }

    const { problem, previous, next, total } = neighbours;
    const content = problem.content;

    const description =
        content.statement ??
        [
            `Module: ${problem.moduleTitle}`,
            `Topic: ${problem.topicTitle}`,
            "",
            "The complete problem statement has not been added to Arcanum yet.",
            "",
            "You can access the original problem using the resource link in the workspace header.",
        ].join("\n");

    // Convert public sample data into the workspace test-case format.
    const testCases = (content.samples ?? []).map((sample) => ({
        id: sample.id,
        input: sample.input,
        expectedOutput: sample.expectedOutput,
    }));

    // Only plain, public fields are passed to the client component.
    // Private hidden tests and reference solutions remain server-side.
    return (
        <CodingWorkspace
            key={problem.id}
            sheetId={SHEET_ID}
            problemId={problem.id}
            problemNumber={problem.order}
            totalProblems={total}
            title={problem.title}
            difficulty={toDifficulty(problem.difficulty)}
            description={description}
            examples={content.examples}
            constraints={content.constraints}
            hints={content.hints}
            details={{
                moduleTitle: problem.moduleTitle,
                topicTitle: problem.topicTitle,
                inputFormat: content.inputFormat,
                outputFormat: content.outputFormat,
                complexity: content.complexity,
                signatures: content.signatures,
                topics: content.topics,
                status: content.status,
            }}
            starterCode={content.starterCode}
            testCases={testCases}
            previousHref={previous ? `/practice/${previous.slug}` : undefined}
            nextHref={next ? `/practice/${next.slug}` : undefined}
            originalUrl={problem.url}
            articleUrl={problem.article}
            videoUrl={problem.video}
        />
    );
}

function WorkspaceLoading() {
    return (
        <div className="flex h-dvh w-full items-center justify-center bg-background">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                Loading coding workspace...
            </div>
        </div>
    );
}

export default function PracticeProblemPage({
    params,
}: PracticeProblemPageProps) {
    return (
        <Suspense fallback={<WorkspaceLoading />}>
            <PracticeProblemContent params={params} />
        </Suspense>
    );
}
