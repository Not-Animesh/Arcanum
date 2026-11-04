/**
 * Audits src/data/learning/sheets/dsa-a2z.json.
 *
 *   pnpm dlx tsx scripts/audit-dsa-a2z.ts [--expect 402] [--sheet path/to/other.json]
 *
 * Exit code 1 if any ERROR is found. WARNINGs and INFO never fail the run.
 * This script only reports what it can actually check from the files; it does
 * not fetch original problem pages or execute any code.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function arg(name: string): string | undefined {
    const i = process.argv.indexOf(name);
    return i >= 0 ? process.argv[i + 1] : undefined;
}

const SHEET = path.resolve(root, arg("--sheet") ?? "src/data/learning/sheets/dsa-a2z.json");
const EXPECT = Number(arg("--expect") ?? 402);
const LANGS = ["python", "javascript", "typescript", "java", "cpp"];

/* eslint-disable @typescript-eslint/no-explicit-any */
const sheet = JSON.parse(fs.readFileSync(SHEET, "utf8"));
const problems: any[] = sheet.problems ?? [];

const errors: string[] = [];
const warnings: string[] = [];
const info: string[] = [];

// ---- counts ---------------------------------------------------------------
if (problems.length !== EXPECT) errors.push(`Problem count ${problems.length} != expected ${EXPECT}`);
if (sheet.meta?.problemCount !== problems.length) {
    errors.push(`meta.problemCount ${sheet.meta?.problemCount} != actual ${problems.length}`);
}

const stepCounts = new Map<number, number>();
for (const p of problems) stepCounts.set(p.step, (stepCounts.get(p.step) ?? 0) + 1);
for (const s of sheet.meta?.steps ?? []) {
    if ((stepCounts.get(s.n) ?? 0) !== s.count) {
        errors.push(`Step ${s.n} (${s.title}): meta says ${s.count}, actual ${stepCounts.get(s.n) ?? 0}`);
    }
}

// ---- uniqueness / ordering ------------------------------------------------
function dupes(values: string[]): string[] {
    const seen = new Set<string>();
    const out = new Set<string>();
    for (const v of values) (seen.has(v) ? out : seen).add(v);
    return [...out];
}

for (const d of dupes(problems.map((p) => p.id))) errors.push(`Duplicate id: ${d}`);
for (const d of dupes(problems.map((p) => p.slug))) errors.push(`Duplicate slug: ${d}`);
for (const d of dupes(problems.map((p) => String(p.order)))) errors.push(`Duplicate order: ${d}`);

const sorted = [...problems].sort((a, b) => a.order - b.order);
sorted.forEach((p, i) => {
    if (p.order !== i + 1) errors.push(`Order gap/mismatch at position ${i + 1}: ${p.id} has order ${p.order}`);
});
for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].step < sorted[i - 1].step) errors.push(`Step goes backwards at ${sorted[i].id}`);
}

// ---- mapping --------------------------------------------------------------
const moduleIds = new Set((sheet.modules ?? []).map((m: any) => m.id));
const topicIds = new Set((sheet.topics ?? []).map((t: any) => t.id));
for (const p of problems) {
    if (!p.moduleId || !moduleIds.has(p.moduleId)) errors.push(`${p.id}: unknown moduleId ${p.moduleId}`);
    if (!p.topicId || !topicIds.has(p.topicId)) errors.push(`${p.id}: unknown topicId ${p.topicId}`);
}
const medium = problems.filter((p) => p.mappingConfidence === "Medium").length;
info.push(`${medium} problems have Medium mapping confidence (review recommended).`);

// ---- source quality -------------------------------------------------------
const byLc = new Map<string, string[]>();
for (const p of problems) {
    if (!p.lcSlug) continue;
    byLc.set(p.lcSlug, [...(byLc.get(p.lcSlug) ?? []), p.id]);
}
for (const [lc, ids] of byLc) {
    if (ids.length > 1) warnings.push(`Shared LeetCode slug '${lc}': ${ids.join(", ")}`);
}

const suspect = problems.filter((p) => p.content?.sourceMatch === "suspect");
const mismatch = problems.filter((p) => p.content?.sourceMatch === "mismatch");
const unknownMatch = problems.filter((p) => p.content?.sourceMatch === "unknown");
if (suspect.length) warnings.push(`${suspect.length} suspect source URLs: ${suspect.map((p) => p.id).join(", ")}`);
if (mismatch.length) errors.push(`${mismatch.length} confirmed mismatched URLs remain: ${mismatch.map((p) => p.id).join(", ")}`);
info.push(`${unknownMatch.length} problems have sourceMatch=unknown.`);

const unrated = problems.filter((p) => !p.difficulty);
info.push(`${unrated.length} problems have no verified difficulty.`);
info.push(`${problems.filter((p) => p.premium).length} premium (original not fetchable).`);

const oddSlugs = problems.filter((p) => /[^a-z0-9-]/.test(p.slug));
if (oddSlugs.length) {
    warnings.push(
        `${oddSlugs.length} slugs contain characters other than a-z, 0-9, '-' (URL-encoding risk): ${oddSlugs
            .map((p) => p.slug)
            .slice(0, 8)
            .join(", ")}${oddSlugs.length > 8 ? ", …" : ""}`,
    );
}

// ---- content completeness -------------------------------------------------
const status = new Map<string, number>();
for (const p of problems) {
    const c = p.content;
    if (!c) {
        errors.push(`${p.id}: missing content block`);
        continue;
    }
    status.set(c.status, (status.get(c.status) ?? 0) + 1);

    if (c.status !== "complete") continue;

    const need = (cond: boolean, msg: string) => {
        if (!cond) errors.push(`${p.id} (complete): ${msg}`);
    };

    need(Boolean(c.statement && c.statement.trim().length >= 40), "statement missing or too short");
    need(c.sourceMatch === "exact" || c.sourceMatch === "approximate", `sourceMatch is '${c.sourceMatch}'`);
    need(c.source?.verification !== "unverified", "source not verified");
    need(c.executionMode !== null, "executionMode not set");

    if (c.executionMode !== "none") {
        need((c.examples?.length ?? 0) >= 1, "no examples");
        need((c.constraints?.length ?? 0) >= 1, "no constraints");
        need(Boolean(c.complexity), "no complexity");
        need((c.hints?.length ?? 0) >= 1, "no hints");
        need((c.topics?.length ?? 0) >= 1, "no topics");
        need((c.samples?.length ?? 0) >= 1, "no sample tests");
        need(Boolean(c.comparator), "no comparator");
        for (const l of LANGS) need(Boolean(c.starterCode?.[l]), `no ${l} starter code`);
        need(Boolean(p.private?.solutions && Object.keys(p.private.solutions).length), "no reference solution");
        need((p.private?.hiddenTests?.length ?? 0) >= 1, "no hidden tests");
    }
    if (c.executionMode === "function") {
        need(Boolean(c.signature), "function mode without signature spec");
        for (const l of LANGS) need(Boolean(c.signatures?.[l]), `no ${l} signature text`);
    }
    for (const t of [...(c.samples ?? []), ...(p.private?.hiddenTests ?? [])]) {
        if (!t.origin || !t.validatedBy) errors.push(`${p.id}: test ${t.id} lacks origin/validatedBy`);
        if (t.origin === "official-sample" && t.validatedBy !== "original-source") {
            errors.push(`${p.id}: test ${t.id} claims official-sample but is not validated by original source`);
        }
    }
}

// ---- bundle-leak check ----------------------------------------------------
function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".next") continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

const srcDir = path.join(root, "src");
if (fs.existsSync(srcDir)) {
    const hasPrivate = problems.some((p) => p.private);
    for (const file of walk(srcDir)) {
        const text = fs.readFileSync(file, "utf8");
        const isClient = /^\s*(\/\/.*\n|\/\*[\s\S]*?\*\/\s*)*["']use client["']/.test(text);
        if (!isClient) continue;
        const rel = path.relative(root, file);
        if (/sheets\/dsa-a2z\.json|lib\/sheets\/server|dsa-a2z-data/.test(text)) {
            (hasPrivate ? errors : warnings).push(
                `${rel}: client component imports the sheet (${hasPrivate ? "LEAKS private content" : "bundles the whole catalogue"})`,
            );
        }
    }
    if (hasPrivate) {
        const importers = walk(srcDir).filter((f) => /dsa-a2z\.json/.test(fs.readFileSync(f, "utf8")));
        for (const f of importers) {
            const rel = path.relative(root, f).replace(/\\/g, "/");
            if (!rel.endsWith("lib/sheets/server.ts")) {
                errors.push(`${rel}: imports the sheet JSON directly; only lib/sheets/server.ts may`);
            }
        }
    }
}

// ---- report ---------------------------------------------------------------
console.log(`Sheet: ${path.relative(root, SHEET)}`);
console.log(`Problems: ${problems.length} (expected ${EXPECT})`);
console.log(
    "Content status: " +
    (["complete", "partial", "unverified", "missing"] as const)
        .map((s) => `${s}=${status.get(s) ?? 0}`)
        .join("  "),
);

for (const [label, list] of [
    ["INFO", info],
    ["WARNING", warnings],
    ["ERROR", errors],
] as const) {
    if (!list.length) continue;
    console.log(`\n${label} (${list.length})`);
    for (const line of list.slice(0, 60)) console.log("  - " + line);
    if (list.length > 60) console.log(`  … and ${list.length - 60} more`);
}

if (errors.length) {
    console.error(`\nAudit FAILED with ${errors.length} error(s).`);
    process.exit(1);
}
console.log("\nAudit passed (no errors). Warnings above still need review.");
