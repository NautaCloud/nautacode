#!/usr/bin/env bun
// Usage: bun run script/size-report.ts [--base=<ref>] [--artifact=<file>]...
// Prints a markdown report of tracked repository size, optionally against a base ref and with artifact sizes (NC-031).
// Informational only: it never fails the build. Writes to $GITHUB_STEP_SUMMARY when set.
import { $ } from "bun"
import { appendFile } from "node:fs/promises"
import path from "node:path"
import { format, measureArtifact, parseLsTree, summarize } from "../packages/script/src/size-report"

const root = path.resolve(import.meta.dir, "..")
process.chdir(root)

const arg = (name: string) => process.argv.filter((item) => item.startsWith(`--${name}=`)).map((item) => item.slice(name.length + 3))
const baseRef = arg("base")[0]

const tree = async (ref: string) => summarize(parseLsTree(await $`git ls-tree -r -l ${ref}`.text()))
const head = await tree("HEAD")
const base = baseRef ? await tree(baseRef).catch(() => undefined) : undefined
if (baseRef && !base) console.warn(`warning: could not read ${baseRef}; reporting head only`)

const artifacts = await Promise.all(
  arg("artifact").map(async (file) => measureArtifact(path.basename(file), new Uint8Array(await Bun.file(file).arrayBuffer()))),
)

const report = format({ head, base, baseRef, artifacts })
console.log(report)
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report)
