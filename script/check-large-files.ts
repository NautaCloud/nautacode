#!/usr/bin/env bun
// Usage: bun run script/check-large-files.ts [base-ref] [--max-bytes=N] [--include-untracked]
// Fails when the commits since the merge base add large or binary files that are not allowlisted (NC-041).
import { $ } from "bun"
import { stat } from "node:fs/promises"
import path from "node:path"
import { check, DEFAULT_MAX_BYTES, format, parseAllowlist } from "../packages/script/src/large-files"

const root = path.resolve(import.meta.dir, "..")
process.chdir(root)

const base = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "origin/dev"
const maxArg = process.argv.find((arg) => arg.startsWith("--max-bytes="))
const maxBytes = maxArg ? Number(maxArg.slice("--max-bytes=".length)) : DEFAULT_MAX_BYTES
if (!Number.isFinite(maxBytes) || maxBytes <= 0) throw new Error("--max-bytes must be a positive number")

const split = (text: string) => text.split("\0").filter(Boolean)
const committed = split(await $`git diff --name-only --diff-filter=AM -z ${base}...HEAD`.text())
// Lets a contributor check a working tree before committing.
const untracked = process.argv.includes("--include-untracked")
  ? split(await $`git ls-files --others --exclude-standard -z`.text())
  : []
const names = [...new Set([...committed, ...untracked])]

const entries = (
  await Promise.all(
    names.map(async (name) => {
      const info = await stat(name).catch(() => undefined)
      return info?.isFile() ? { path: name, bytes: info.size } : undefined
    }),
  )
).filter((entry) => entry !== undefined)

const allow = parseAllowlist(await Bun.file(".github/large-files-allowlist.txt").text().catch(() => ""))
const violations = check(entries, { maxBytes, allow })
if (violations.length > 0) {
  console.error(format(violations, maxBytes))
  process.exit(1)
}
console.log(`ok: ${entries.length} added or changed files checked against ${base}`)
