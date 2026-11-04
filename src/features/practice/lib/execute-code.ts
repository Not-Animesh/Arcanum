
import type { ProgrammingLanguage } from "../components/workspace/code-editor";
import type { ExecutionResult } from "../components/workspace/workspace-console";

export async function executeCode(
    code: string,
    language: ProgrammingLanguage,
    stdin = ""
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
