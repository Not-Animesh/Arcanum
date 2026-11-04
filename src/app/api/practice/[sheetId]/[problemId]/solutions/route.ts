import { NextResponse } from "next/server";
import { getPrivateProblemData } from "@/features/practice/lib/sheets/server";

const LANGUAGES = [
    "javascript",
    "typescript",
    "cpp",
    "python",
    "java",
] as const;

interface StoredSolution {
    code: string;
    validated?: boolean;
}

function normalizeSolution(value: unknown): StoredSolution | null {
    if (typeof value === "string") {
        return { code: value };
    }

    if (
        value &&
        typeof value === "object" &&
        "code" in value &&
        typeof value.code === "string"
    ) {
        return {
            code: value.code,
            validated:
                "validated" in value && typeof value.validated === "boolean"
                    ? value.validated
                    : undefined,
        };
    }

    return null;
}

export async function GET(
    _request: Request,
    {
        params,
    }: {
        params: Promise<{
            sheetId: string;
            problemId: string;
        }>;
    },
) {
    try {
        const { sheetId, problemId } = await params;

        if (!sheetId || !problemId) {
            return NextResponse.json(
                { error: "Missing sheet or problem ID." },
                { status: 400 },
            );
        }

        const privateData = getPrivateProblemData(sheetId, problemId);

        if (!privateData) {
            return NextResponse.json(
                { error: "Reference solutions are not available." },
                { status: 404 },
            );
        }

        // The JSON dataset stores each solution as { code, validated }.
        // Normalize it before returning data to the client.
        const rawSolutions = privateData.solutions as unknown as
            Record<string, unknown>;

        const solutions = Object.fromEntries(
            LANGUAGES.map((language) => [
                language,
                normalizeSolution(rawSolutions?.[language]),
            ]),
        );

        return NextResponse.json(
            { solutions },
            {
                headers: {
                    "Cache-Control": "private, no-store",
                },
            },
        );
    } catch (error) {
        console.error("Reference solution API error:", error);

        return NextResponse.json(
            { error: "Unable to load reference solutions." },
            { status: 500 },
        );
    }
}