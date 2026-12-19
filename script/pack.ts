#!/usr/bin/env bun

import { Script } from "@opencode/script"
import { $ } from "bun"
import { rm } from "node:fs/promises"
import path from "node:path"

// Packs the NautaCode CLI, the only published package, after `bun run build` in packages/cli. Outputs land in
// dist/npm and dist/archives with a SHA256SUMS file. Workspace packages are compiled into the binary, so they are
// not packed. The version comes from the build environment (OPENCODE_VERSION, kept for upstream build compatibility).
const root = path.resolve(import.meta.dir, "..")
process.chdir(root)
console.log(`=== packing nautacode ${Script.version} (${Script.channel}) ===\n`)

await rm("dist/npm", { recursive: true, force: true })
await rm("dist/archives", { recursive: true, force: true })
await rm("dist/SHA256SUMS", { force: true })
await $`bun run pack`.cwd(path.join("packages", "cli"))
