#!/usr/bin/env bun
// Usage: bun run script/size-budget.ts [--dir=dist/npm]
// Compares the packed npm packages with docs/maintainer/size-budget.json (NC-031) and exits 1 when one is over its limit
// or a budgeted package was not produced. Packages with no limit yet are listed and never fail. Writes the table to
// $GITHUB_STEP_SUMMARY when set.
import { appendFile, readdir, stat } from "node:fs/promises"
import path from "node:path"
import { check, failed, format, missing, type Budgets } from "../packages/script/src/size-budget"

const root = path.resolve(import.meta.dir, "..")
const dir = path.resolve(root, process.argv.find((item) => item.startsWith("--dir="))?.slice(6) ?? "dist/npm")
const budgets = (await Bun.file(path.join(root, "docs/maintainer/size-budget.json")).json()) as Budgets

const sizes: Record<string, number> = {}
for (const file of await readdir(dir)) if (file.endsWith(".tgz")) sizes[file] = (await stat(path.join(dir, file))).size
if (Object.keys(sizes).length === 0) throw new Error(`no .tgz packages found in ${dir}`)

const rows = check(budgets, sizes)
const absent = missing(budgets, sizes)
const report = format(rows, absent)
console.log(report)
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report)
if (failed(rows, absent)) {
  console.error("\nA package is over its size budget or missing. Raise the limit in docs/maintainer/size-budget.json only on purpose.")
  process.exit(1)
}
