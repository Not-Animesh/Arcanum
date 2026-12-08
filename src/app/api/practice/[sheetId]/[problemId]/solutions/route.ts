import { NextResponse } from "next/server";

import {
  getPrivateProblemData,
  getPrivateOOPProblemData,
} from "@/features/practice/lib/sheets/server";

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
    value !== null &&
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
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

    // Load private data from the correct dataset.
    const privateData =
      sheetId === "oop"
        ? getPrivateOOPProblemData(problemId)
        : getPrivateProblemData(sheetId, problemId);

    if (!privateData) {
      return NextResponse.json(
        { error: "Reference solutions are not available." },
        { status: 404 },
      );
    }

    const rawSolutions = isRecord(privateData) ? privateData.solutions : null;

    if (!isRecord(rawSolutions)) {
      return NextResponse.json(
        { error: "Reference solutions are not available." },
        { status: 404 },
      );
    }

    // Return reference answers only.
    // Hidden tests and other private data are never exposed.
    const solutions = Object.fromEntries(
      LANGUAGES.map((language) => [
        language,
        normalizeSolution(rawSolutions[language]),
      ]),
    );

    const hasAnySolution = Object.values(solutions).some(
      (solution) => solution !== null,
    );

    if (!hasAnySolution) {
      return NextResponse.json(
        { error: "No reference solutions are available." },
        { status: 404 },
      );
    }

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
