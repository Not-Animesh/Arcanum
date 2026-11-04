
import type { ProgrammingLanguage } from "../components/workspace/code-editor";
import type { ExecutionResult } from "../components/workspace/workspace-console";

export interface FunctionExecutionConfig {
    mode: "function";
    entryPoint: string;
    inputParser: "tokens";
    outputSerializer: "newline-joined-lines";
    params: {
        name: string;
        type: string;
    }[];
    drivers: Partial<
        Record<
            ProgrammingLanguage,
            | {
                kind: "function";
                functionName: string;
            }
            | {
                kind: "class-method";
                className: string;
                methodName: string;
            }
        >
    >;
}

export async function executeCode(
    code: string,
    language: ProgrammingLanguage,
    stdin = "",
    execution?: FunctionExecutionConfig,
): Promise<ExecutionResult> {
    try {
        const response = await fetch("/api/code/execute", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                code,
                language,
                stdin,
                execution,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                status: "error",
                error: data.error || "Execution failed.",
            };
        }

        return {
            status: data.status || "error",
            output: data.output ?? "",
            expectedOutput: data.expectedOutput,
            error: data.error,
            runtime: data.runtime,
            memory: data.memory,
        };
    } catch (error) {
        console.error("Code execution request failed:", error);

        return {
            status: "error",
            error: "Unable to connect to the code execution service.",
        };
    }
}
