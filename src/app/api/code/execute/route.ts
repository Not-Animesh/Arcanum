import { NextRequest, NextResponse } from "next/server";


type Language = "python" | "javascript" | "typescript" | "java" | "cpp";

type Judge0Result = {
    token?: string;
    stdout?: string | null;
    stderr?: string | null;
    compile_output?: string | null;
    message?: string | null;
    time?: string | null;
    memory?: number | null;
    status?: {
        id?: number;
        description?: string;
    };
};

const LANGUAGE_IDS: Record<Language, number> = {
    python: 71,
    javascript: 63,
    typescript: 74,
    java: 62,
    cpp: 54,
};

const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

function isLanguage(value: unknown): value is Language {
    return (
        typeof value === "string" &&
        Object.prototype.hasOwnProperty.call(LANGUAGE_IDS, value)
    );
}

function getJudge0Config() {
    const baseUrl = (
        process.env.JUDGE0_API_URL || "https://ce.judge0.com"
    ).replace(/\/+$/, "");

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
    };

    if (process.env.JUDGE0_API_KEY) {
        headers["X-Auth-Token"] = process.env.JUDGE0_API_KEY;
    }

    return { baseUrl, headers };
}

function getFailureMessage(result: Judge0Result) {
    return (
        result.compile_output?.trim() ||
        result.stderr?.trim() ||
        result.message?.trim() ||
        result.status?.description ||
        "The program could not be executed."
    );
}

function getExecutionStatus(statusId: number | undefined) {
    // This endpoint runs a program but does not compare it with problem tests.
    // Therefore Judge0 status 3 means "executed", not problem "Accepted".
    if (statusId === 3) return "executed" as const;
    return "error" as const;
}

export async function POST(request: NextRequest) {
    try {
        const body: unknown = await request.json();

        if (!body || typeof body !== "object") {
            return NextResponse.json(
                { error: "Invalid execution request." },
                { status: 400 },
            );
        }

        const { code, language, stdin = "" } = body as Record<string, unknown>;

        if (
            typeof code !== "string" ||
            !code.trim() ||
            code.length > 100_000 ||
            !isLanguage(language) ||
            typeof stdin !== "string" ||
            stdin.length > 20_000
        ) {
            return NextResponse.json(
                { error: "Invalid execution request." },
                { status: 400 },
            );
        }

        const { baseUrl, headers } = getJudge0Config();

        let submissionResponse: Response;

        try {
            submissionResponse = await fetch(
                `${baseUrl}/submissions?base64_encoded=false&wait=false`,
                {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        source_code:
                            language === "typescript"
                                ? `/// <reference lib="es2015" />\n${code}`
                                : code,
                        language_id: LANGUAGE_IDS[language],
                        stdin,
                        cpu_time_limit: 5,
                        wall_time_limit: 10,
                        memory_limit: 262_144,
                    }),
                    cache: "no-store",
                    signal: AbortSignal.timeout(10_000),
                },
            );
        } catch {
            return NextResponse.json(
                { error: "Unable to connect to the code execution service." },
                { status: 502 },
            );
        }

        if (!submissionResponse.ok) {
            // Do not return provider response bodies: they may contain
            // infrastructure details or credentials.
            return NextResponse.json(
                { error: "The code execution service rejected the request." },
                { status: 502 },
            );
        }

        const submission = (await submissionResponse.json()) as {
            token?: string;
        };

        if (typeof submission.token !== "string" || !submission.token) {
            return NextResponse.json(
                { error: "The execution service did not return a submission token." },
                { status: 502 },
            );
        }

        const token = submission.token;

        for (let attempt = 0; attempt < 20; attempt += 1) {
            await sleep(800);

            const resultResponse = await fetch(
                `${baseUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=false`,
                {
                    headers,
                    cache: "no-store",
                    signal: AbortSignal.timeout(10_000),
                },
            );

            if (!resultResponse.ok) {
                return NextResponse.json(
                    { error: "Unable to retrieve the execution result." },
                    { status: 502 },
                );
            }

            const result = (await resultResponse.json()) as Judge0Result;
            const statusId = result.status?.id;

            if (statusId === 1 || statusId === 2 || statusId == null) {
                continue;
            }

            const status = getExecutionStatus(statusId);

            return NextResponse.json({
                status,
                output: result.stdout ?? "",
                error: status === "executed" ? undefined : getFailureMessage(result),
                runtime:
                    result.time != null ? `${result.time} s` : undefined,
                memory:
                    result.memory != null
                        ? `${(result.memory / 1024).toFixed(2)} MB`
                        : undefined,
                judgeStatus: result.status?.description ?? "Unknown",
            });
        }

        return NextResponse.json(
            {
                status: "error",
                error: "Execution timed out while waiting for the code execution service.",
            },
            { status: 504 },
        );
    } catch (error) {
        // Keep source code, stdin, tokens, and provider response bodies out of logs.
        console.error(
            "Code execution route failed:",
            error instanceof Error ? error.message : "Unknown error",
        );

        return NextResponse.json(
            { error: "Code execution failed. Please try again." },
            { status: 500 },
        );
    }
}
