/**
 * Merges the two existing catalogues into the single sheet file.
 *
 *   src/data/learning/dsa-a2z.json   (catalogue + meta)
 * + src/data/learning/dsa-problems.ts (moduleId/topicId mapping)
 * -> src/data/learning/sheets/dsa-a2z.json
 *
 * Non-destructive: it never deletes the old files. It aborts (exit 1) if the
 * two sources disagree on any overlapping field, unless --force is given.
 *
 * Run from the my-app folder:
 *   pnpm dlx tsx scripts/migrate-dsa-a2z.ts
 */
import fs from "node:fs";
import path from "node:path";

import { DSA_PROBLEMS } from "../src/data/learning/dsa-problems";

const root = process.cwd();
const OLD_JSON = path.join(root, "src/data/learning/dsa-a2z.json");
const NEW_JSON = path.join(root, "src/data/learning/sheets/dsa-a2z.json");
const FORCE = process.argv.includes("--force");

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = Record<string, any>;

const OVERLAP_FIELDS = [
    "order",
    "title",
    "step",
    "stepTitle",
    "topic",
    "tier",
    "difficulty",
    "difficultySource",
    "platform",
    "url",
    "article",
    "video",
    "premium",
    "duration",
    "slug",
    "lcSlug",
] as const;

/**
 * Entries whose catalogue URL probably points at a DIFFERENT problem.
 * Written from memory, NOT fetched: each one must be checked during content
 * research and either corrected or rewritten as independent content.
 */
const SUSPECT_SOURCE: Record<string, string> = {
    "a2z-41": "GfG slug 'who-will-win-…' does not look like Linear Search.",
    "a2z-39": "LeetCode rotate-array rotates RIGHT; sheet item is a LEFT rotation.",
    "a2z-40": "LeetCode rotate-array rotates RIGHT; sheet item is a LEFT rotation by one.",
    "a2z-344": "LeetCode 'frequency of the most frequent element' is a different problem.",
    "a2z-25": "LeetCode merge-sorted-array allows extra space; sheet item does not.",
    "a2z-379": "LeetCode 'sorted and rotated' check differs from a plain sorted check.",
    "a2z-352": "LeetCode delete-node takes the node itself, not the head.",
    "a2z-501": "Points at course-schedule (directed); sheet item is an undirected graph.",
    "a2z-498": "Points at an unrelated LeetCode problem (non-overlapping substrings).",
    "a2z-98": "LeetCode max-sum BST has a different objective from 'largest BST'.",
    "a2z-983": "LeetCode counts additions, sheet item counts bracket reversals.",
    "a2z-276": "LeetCode parsing-a-boolean-expression is a different problem.",
    "a2z-320": "LeetCode 1755 has different constraints from the classic DP version.",
    "a2z-979": "repeated-string-match is not the Rabin-Karp algorithm problem.",
    "a2z-138": "Same LeetCode URL as Morris Inorder.",
    "a2z-651": "LeetCode count-primes counts primes below n, not in a range L..R.",
};

function numericKey(id: string): number[] {
    return (id.match(/\d+/g) ?? []).map(Number);
}

function compareIds(a: string, b: string): number {
    const ka = numericKey(a);
    const kb = numericKey(b);
    for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
        const d = (ka[i] ?? 0) - (kb[i] ?? 0);
        if (d !== 0) return d;
    }
    return 0;
}

function main() {
    const old = JSON.parse(fs.readFileSync(OLD_JSON, "utf8")) as Json;
    const oldProblems = old.problems as Json[];

    const errors: string[] = [];

    // --- id/slug sanity -----------------------------------------------------
    const tsById = new Map(DSA_PROBLEMS.map((p) => [p.id, p]));
    if (tsById.size !== DSA_PROBLEMS.length) errors.push("Duplicate ids in dsa-problems.ts");

    const jsonIds = new Set<string>();
    for (const p of oldProblems) {
        if (jsonIds.has(p.id)) errors.push(`Duplicate id in dsa-a2z.json: ${p.id}`);
        jsonIds.add(p.id);
    }

    for (const id of jsonIds) if (!tsById.has(id)) errors.push(`In JSON only: ${id}`);
    for (const id of tsById.keys()) if (!jsonIds.has(id)) errors.push(`In TS only: ${id}`);

    // --- field-by-field comparison -----------------------------------------
    const diffs: string[] = [];
    for (const p of oldProblems) {
        const t = tsById.get(p.id) as Json | undefined;
        if (!t) continue;
        for (const field of OVERLAP_FIELDS) {
            if (JSON.stringify(p[field]) !== JSON.stringify(t[field])) {
                diffs.push(
                    `${p.id} ${field}: json=${JSON.stringify(p[field])} ts=${JSON.stringify(t[field])}`,
                );
            }
        }
        if (JSON.stringify(p.altUrls) !== JSON.stringify(t.altUrls)) {
            diffs.push(`${p.id} altUrls differ`);
        }
    }

    // --- modules / topics ---------------------------------------------------
    const modules = new Map<string, { id: string; title: string; step: number }>();
    const topics = new Map<string, { id: string; moduleId: string; title: string }>();
    for (const t of DSA_PROBLEMS) {
        const existing = modules.get(t.moduleId);
        if (existing && existing.step !== t.step) {
            errors.push(`Module ${t.moduleId} spans steps ${existing.step} and ${t.step}`);
        }
        modules.set(t.moduleId, { id: t.moduleId, title: t.moduleTitle, step: t.step });

        const topic = topics.get(t.topicId);
        if (topic && topic.moduleId !== t.moduleId) {
            errors.push(`Topic ${t.topicId} appears under two modules`);
        }
        topics.set(t.topicId, { id: t.topicId, moduleId: t.moduleId, title: t.topicTitle });
    }

    // --- report -------------------------------------------------------------
    console.log(`JSON problems : ${oldProblems.length}`);
    console.log(`TS problems   : ${DSA_PROBLEMS.length}`);
    console.log(`Modules       : ${modules.size}`);
    console.log(`Topics        : ${topics.size}`);
    console.log(`Field diffs   : ${diffs.length}`);
    for (const line of diffs.slice(0, 40)) console.log("  - " + line);
    if (diffs.length > 40) console.log(`  … and ${diffs.length - 40} more`);
    for (const e of errors) console.error("ERROR:", e);

    if ((errors.length || diffs.length) && !FORCE) {
        console.error("\nAborting: sources disagree. Resolve, or re-run with --force (JSON wins).");
        process.exit(1);
    }

    // --- build --------------------------------------------------------------
    const today = new Date().toISOString().slice(0, 10);

    const problems = oldProblems
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((p) => {
            const t = tsById.get(p.id)!;
            const suspectNote = SUSPECT_SOURCE[p.id];
            const premium = Boolean(p.premium);

            return {
                id: p.id,
                order: p.order,
                title: p.title,
                step: p.step,
                stepTitle: p.stepTitle,
                topic: p.topic,
                tier: p.tier,
                difficulty: p.difficulty,
                difficultySource: p.difficultySource,
                platform: p.platform,
                url: p.url,
                altUrls: p.altUrls,
                article: p.article,
                video: p.video,
                premium,
                duration: p.duration,
                slug: p.slug,
                lcSlug: p.lcSlug,
                moduleId: t.moduleId,
                moduleTitle: t.moduleTitle,
                topicId: t.topicId,
                topicTitle: t.topicTitle,
                mappingConfidence: t.mappingConfidence,
                mappingNote: t.mappingNote,
                content: {
                    status: "missing",
                    source: {
                        type: premium ? "independent" : "original",
                        url: p.url,
                        verification: premium ? "unavailable" : "unverified",
                        checkedOn: null,
                        ...(premium ? { note: "LeetCode premium: original not fetchable." } : {}),
                        ...(suspectNote ? { note: suspectNote } : {}),
                    },
                    sourceMatch: suspectNote ? "suspect" : "unknown",
                    executionMode: null,
                    statement: null,
                    examples: [],
                    constraints: [],
                    complexity: null,
                    hints: [],
                    topics: [],
                    samples: [],
                },
            };
        });

    const out = {
        meta: {
            id: "dsa-a2z",
            schemaVersion: 1,
            ...old.meta,
            problemCount: problems.length,
            migratedOn: today,
        },
        modules: [...modules.values()].sort((a, b) => compareIds(a.id, b.id)),
        topics: [...topics.values()].sort((a, b) => compareIds(a.id, b.id)),
        problems,
    };

    fs.mkdirSync(path.dirname(NEW_JSON), { recursive: true });
    fs.writeFileSync(NEW_JSON, JSON.stringify(out, null, 2) + "\n", "utf8");

    console.log(`\nWrote ${path.relative(root, NEW_JSON)} (${problems.length} problems).`);
    console.log("Old files were NOT deleted.");
}

main();
