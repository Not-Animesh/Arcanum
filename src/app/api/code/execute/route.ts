import { NextRequest, NextResponse } from "next/server";

type Language = "python" | "javascript" | "typescript" | "java" | "cpp";

type Driver =
    | { kind: "function"; functionName: string }
    | { kind: "class-method"; className: string; methodName: string };

interface FunctionExecutionConfig {
    mode: "function";
    entryPoint: string;
    inputParser: "tokens";
    outputSerializer: "newline-joined-lines";
    params: { name: string; type: string }[];
    drivers: Partial<Record<Language, Driver>>;
}

type Judge0Result = {
    stdout?: string | null;
    stderr?: string | null;
    compile_output?: string | null;
    message?: string | null;
    time?: string | null;
    memory?: number | null;
    status?: { id?: number; description?: string };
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

function isExecutionConfig(
    value: unknown,
): value is FunctionExecutionConfig {
    if (!value || typeof value !== "object") return false;

    const config = value as Record<string, unknown>;

    return (
        config.mode === "function" &&
        config.inputParser === "tokens" &&
        config.outputSerializer === "newline-joined-lines" &&
        typeof config.entryPoint === "string" &&
        Array.isArray(config.params) &&
        typeof config.drivers === "object" &&
        config.drivers !== null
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
function decodeJudge0Field(value: string | null | undefined) {
    if (!value) return value ?? null;

    return Buffer.from(value, "base64").toString("utf8");
}

function parseValueExpression(
    language: Language,
    type: string,
    token: string,
): string {
    const normalized = type.toLowerCase().replace(/\s+/g, "");

    if (
        normalized.includes("float") ||
        normalized.includes("double")
    ) {
        if (language === "python") return `float(${token})`;
        if (language === "java") return `Double.parseDouble(${token})`;
        if (language === "cpp") return `stod(${token})`;
        return `Number(${token})`;
    }

    if (
        normalized.includes("bool")
    ) {
        if (language === "python") {
            return `(${token}.lower() in ("true", "1"))`;
        }
        if (language === "java") {
            return `Boolean.parseBoolean(${token})`;
        }
        if (language === "cpp") {
            return `(${token} == "true" || ${token} == "1")`;
        }
        return `(${token} === "true" || ${token} === "1")`;
    }

    if (
        normalized.includes("string") ||
        normalized === "str"
    ) {
        return token;
    }

    if (normalized === "char") {
        if (language === "python") return `${token}[0]`;
        if (language === "java") return `${token}.charAt(0)`;
        if (language === "cpp") return `${token}[0]`;
        return `${token}[0]`;
    }

    if (
        normalized.includes("long") ||
        normalized.includes("int64")
    ) {
        if (language === "python") return `int(${token})`;
        if (language === "java") return `Long.parseLong(${token})`;
        if (language === "cpp") return `stoll(${token})`;
        return `Number(${token})`;
    }

    if (language === "python") return `int(${token})`;
    if (language === "java") return `Integer.parseInt(${token})`;
    if (language === "cpp") return `stoi(${token})`;

    return `Number(${token})`;
}

function validateDriver(driver: Driver) {
    if (
        driver.kind === "function" &&
        !/^[A-Za-z_$][\w$]*$/.test(driver.functionName)
    ) {
        throw new Error("Invalid function name in execution configuration.");
    }

    if (
        driver.kind === "class-method" &&
        (
            !/^[A-Za-z_$][\w$]*$/.test(driver.className) ||
            !/^[A-Za-z_$][\w$]*$/.test(driver.methodName)
        )
    ) {
        throw new Error("Invalid class or method name in execution configuration.");
    }
}

function buildFunctionSource(
    code: string,
    language: Language,
    config: FunctionExecutionConfig,
): string {
    const driver = config.drivers[language];

    if (!driver) {
        throw new Error(`No execution driver configured for ${language}.`);
    }

    validateDriver(driver);

    if (
        config.params.length === 0 ||
        config.params.length > 20 ||
        config.params.some(
            (param) =>
                !param ||
                typeof param.name !== "string" ||
                !/^[A-Za-z_]\w*$/.test(param.name) ||
                typeof param.type !== "string",
        )
    ) {
        throw new Error("Invalid function parameter configuration.");
    }

    const count = config.params.length;

    // --------------------------------------------------
    // PYTHON
    // --------------------------------------------------

    if (language === "python") {
        const args = config.params
            .map((param, index) =>
                parseValueExpression(
                    language,
                    param.type,
                    `tokens[${index}]`,
                ),
            )
            .join(", ");

        const call =
            driver.kind === "function"
                ? `${driver.functionName}(${args})`
                : `${driver.className}().${driver.methodName}(${args})`;

        return `from __future__ import annotations

${code}

import sys

tokens = sys.stdin.read().split()

if len(tokens) < ${count}:
    raise ValueError("Insufficient input values")

result = ${call}

if isinstance(result, (list, tuple)):
    for item in result:
        print(item)
elif result is not None:
    print(result)
`;
    }

    // --------------------------------------------------
    // JAVASCRIPT
    // --------------------------------------------------

    if (language === "javascript") {
        const args = config.params
            .map((param, index) =>
                parseValueExpression(
                    language,
                    param.type,
                    `tokens[${index}]`,
                ),
            )
            .join(", ");

        const call =
            driver.kind === "function"
                ? `${driver.functionName}(${args})`
                : `new ${driver.className}().${driver.methodName}(${args})`;

        return `${code}

const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim();
const tokens = input ? input.split(/\\s+/) : [];

if (tokens.length < ${count}) {
    throw new Error("Insufficient input values");
}

const result = ${call};

if (Array.isArray(result)) {
    console.log(result.map(item => String(item)).join("\\n"));
} else if (result !== undefined && result !== null) {
    console.log(result);
}
`;
    }

    // --------------------------------------------------
    // TYPESCRIPT
    // --------------------------------------------------

    if (language === "typescript") {
        const args = config.params
            .map((param, index) =>
                parseValueExpression(
                    language,
                    param.type,
                    `tokens[${index}]`,
                ),
            )
            .join(", ");

        const call =
            driver.kind === "function"
                ? `${driver.functionName}(${args})`
                : `new ${driver.className}().${driver.methodName}(${args})`;

        return `declare const require: (id: string) => {
    readFileSync(fd: number, encoding: string): string;
};

${code}

const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim();
const tokens = input ? input.split(/\\s+/) : [];

if (tokens.length < ${count}) {
    throw new Error("Insufficient input values");
}

const result = ${call};

if (Array.isArray(result)) {
    console.log(result.map(item => String(item)).join("\\n"));
} else if (result !== undefined && result !== null) {
    console.log(result);
}
`;
    }

    // --------------------------------------------------
    // JAVA
    // --------------------------------------------------

    if (language === "java") {
        const args = config.params
            .map((param, index) =>
                parseValueExpression(
                    language,
                    param.type,
                    `tokens[${index}]`,
                ),
            )
            .join(", ");

        const call =
            driver.kind === "function"
                ? `${driver.functionName}(${args})`
                : `new ${driver.className}().${driver.methodName}(${args})`;

        return `${code}

class Main {
    public static void main(String[] args) {
        java.util.Scanner scanner = new java.util.Scanner(System.in);
        java.util.List<String> inputTokens = new java.util.ArrayList<>();

        while (scanner.hasNext()) {
            inputTokens.add(scanner.next());
        }

        if (inputTokens.size() < ${count}) {
            throw new IllegalArgumentException("Insufficient input values");
        }

        String[] tokens = inputTokens.toArray(new String[0]);

        Object result = ${call};

        if (result == null) {
            return;
        }

        if (result instanceof Iterable<?>) {
            for (Object item : (Iterable<?>) result) {
                System.out.println(item);
            }
        } else if (result.getClass().isArray()) {
            int length = java.lang.reflect.Array.getLength(result);

            for (int i = 0; i < length; i++) {
                System.out.println(java.lang.reflect.Array.get(result, i));
            }
        } else {
            System.out.println(result);
        }
    }
}
`;
    }

    // --------------------------------------------------
    // C++
    // --------------------------------------------------

    const args = config.params
        .map((param, index) =>
            parseValueExpression(
                language,
                param.type,
                `tokens[${index}]`,
            ),
        )
        .join(", ");

    const call =
        driver.kind === "function"
            ? `${driver.functionName}(${args})`
            : `${driver.className}().${driver.methodName}(${args})`;

    return `#include <bits/stdc++.h>
using namespace std;

${code}

// Detect whether a result supports range-based iteration.
template <typename T, typename = void>
struct IsIterable : false_type {};

template <typename T>
struct IsIterable<
    T,
    void_t<
        decltype(begin(declval<T&>())),
        decltype(end(declval<T&>()))
    >
> : true_type {};

// Print scalar values and collections consistently.
template <typename T>
void printResult(const T& value) {
    using Value = decay_t<T>;

    if constexpr (is_same_v<Value, string>) {
        cout << value << '\\n';
    } else if constexpr (is_arithmetic_v<Value>) {
        cout << value << '\\n';
    } else if constexpr (IsIterable<Value>::value) {
        for (const auto& item : value) {
            cout << item << '\\n';
        }
    } else {
        cout << value << '\\n';
    }
}

int main() {
    vector<string> tokens;
    string token;

    while (cin >> token) {
        tokens.push_back(token);
    }

    if (tokens.size() < ${count}) {
        cerr << "Insufficient input values";
        return 1;
    }

    auto result = ${call};
    printResult(result);

    return 0;
}
`;
}

function isTemporaryHttpError(status: number) {
    return status === 429 || status >= 500;
}

async function readErrorResponse(response: Response) {
    const body = await response.text().catch(() => "");

    return body
        ? body.slice(0, 1000)
        : `Judge0 returned HTTP ${response.status}.`;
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

        const {
            code,
            language,
            stdin = "",
            execution,
        } = body as Record<string, unknown>;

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

        let sourceCode = code;

        if (execution !== undefined) {
            if (!isExecutionConfig(execution)) {
                return NextResponse.json(
                    { error: "Invalid function execution configuration." },
                    { status: 400 },
                );
            }

            try {
                sourceCode = buildFunctionSource(
                    code,
                    language,
                    execution,
                );
            } catch (error) {
                return NextResponse.json(
                    {
                        error:
                            error instanceof Error
                                ? error.message
                                : "Unable to prepare function execution.",
                    },
                    { status: 400 },
                );
            }
        }

        if (sourceCode.length > 150_000) {
            return NextResponse.json(
                { error: "Generated source code is too large." },
                { status: 400 },
            );
        }

        const { baseUrl, headers } = getJudge0Config();

        // --------------------------------------------------
        // CREATE JUDGE0 SUBMISSION
        // --------------------------------------------------

        let submissionResponse: Response;

        try {
            submissionResponse = await fetch(
                `${baseUrl}/submissions?base64_encoded=true&wait=false`,
                {
                    method: "POST",
                    headers,
                    body: JSON.stringify({
                        source_code: Buffer.from(
                            language === "typescript"
                                ? `/// <reference lib="es2015" />\n${sourceCode}`
                                : sourceCode,
                            "utf8",
                        ).toString("base64"),

                        language_id: LANGUAGE_IDS[language],

                        stdin: Buffer.from(stdin, "utf8").toString("base64"),

                        cpu_time_limit: 5,
                        wall_time_limit: 10,
                        memory_limit: 262_144,

                        ...(language === "cpp"
                            ? { compiler_options: "-std=c++17" }
                            : {}),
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
            const details = await readErrorResponse(submissionResponse);

            console.error("Judge0 submission request failed:", {
                status: submissionResponse.status,
                details,
            });

            return NextResponse.json(
                {
                    error: isTemporaryHttpError(submissionResponse.status)
                        ? "The execution service is temporarily busy. Try again shortly."
                        : `The execution service rejected the request: ${details}`,
                },
                { status: 502 },
            );
        }

        const submission = (await submissionResponse.json()) as {
            token?: string;
        };

        if (!submission.token) {
            return NextResponse.json(
                {
                    error: "The execution service did not return a submission token.",
                },
                { status: 502 },
            );
        }

        // --------------------------------------------------
        // POLL FOR RESULT
        // Retry temporary HTTP errors instead of failing
        // immediately when Judge0 is busy.
        // --------------------------------------------------

        const maxAttempts = 25;

        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
            await sleep(800);

            let resultResponse: Response;

            try {
                resultResponse = await fetch(
                    `${baseUrl}/submissions/${encodeURIComponent(submission.token)}?base64_encoded=true`,
                    {
                        headers,
                        cache: "no-store",
                        signal: AbortSignal.timeout(10_000),
                    },
                );
            } catch {
                if (attempt < maxAttempts - 1) {
                    continue;
                }

                return NextResponse.json(
                    {
                        error: "The execution service did not respond while retrieving the result. Try again.",
                    },
                    { status: 502 },
                );
            }

            if (!resultResponse.ok) {
                if (
                    isTemporaryHttpError(resultResponse.status) &&
                    attempt < maxAttempts - 1
                ) {
                    continue;
                }

                const details = await readErrorResponse(resultResponse);

                console.error("Judge0 result request failed:", {
                    status: resultResponse.status,
                    details,
                });

                return NextResponse.json(
                    {
                        error: `Unable to retrieve the execution result: ${details}`,
                    },
                    { status: 502 },
                );
            }

            const result =
                (await resultResponse.json()) as Judge0Result;

            result.stdout = decodeJudge0Field(result.stdout);
            result.stderr = decodeJudge0Field(result.stderr);
            result.compile_output = decodeJudge0Field(result.compile_output);
            result.message = decodeJudge0Field(result.message);

            const statusId = result.status?.id;

            // 1 = In Queue, 2 = Processing
            if (statusId === 1 || statusId === 2 || statusId == null) {
                continue;
            }

            const executed = statusId === 3;

            return NextResponse.json({
                status: executed ? "executed" : "error",
                output: result.stdout ?? "",
                error: executed ? undefined : getFailureMessage(result),
                runtime:
                    result.time != null
                        ? `${result.time} s`
                        : undefined,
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