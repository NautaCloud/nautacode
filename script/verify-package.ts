#!/usr/bin/env bun
// Usage: bun run script/verify-package.ts [--offline]
// Installs the packed `@nautacloud/nautacode` package and the platform package for THIS machine from dist/npm into an empty
// directory with npm, the way a user would, then runs the installed command. Fails if anything does not work.
// It checks checksums first, so a corrupted or swapped artifact is caught before it is installed (NC-019, NC-022).
import { createHash } from "node:crypto"
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

const root = path.resolve(import.meta.dir, "..")
const npmDir = path.join(root, "dist", "npm")
const offline = process.argv.includes("--offline")

const platform = { darwin: "darwin", linux: "linux", win32: "windows" }[process.platform] ?? process.platform
const target = `${platform}-${process.arch}`

function fail(message: string): never {
  console.error(`FAIL: ${message}`)
  process.exit(1)
}

// 1. Checksums: every file in SHA256SUMS must match what is on disk.
const sums = (await readFile(path.join(root, "dist", "SHA256SUMS"), "utf8").catch(() => fail("dist/SHA256SUMS is missing")))
  .split("\n")
  .filter(Boolean)
for (const line of sums) {
  const [expected, file] = line.split(/\s{2}/)
  const actual = createHash("sha256")
    .update(new Uint8Array(await readFile(path.join(root, "dist", file!))))
    .digest("hex")
  if (actual !== expected) fail(`checksum mismatch for ${file}`)
}
console.log(`ok: ${sums.length} checksums match`)

// 2. Find the tarballs for this machine.
const files = await readdir(npmDir)
const main = files.find((name) => /^nautacloud-nautacode-\d/.test(name))
// The version digit after the target keeps `linux-x64` from matching the `-musl` and `-baseline` variants.
const platformPackage = files.find((name) => new RegExp(`^nautacloud-nautacode-cli-${target}-\\d`).test(name))
if (!main) fail("no nautacloud-nautacode-<version>.tgz in dist/npm")
if (!platformPackage) fail(`no platform package for ${target} in dist/npm; build for this platform first`)

// 3. Install into an empty prefix and run the command.
const prefix = await mkdtemp(path.join(tmpdir(), "nautacode-verify-"))
try {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm"
  const install = Bun.spawn({
    cmd: [
      npm,
      "install",
      "--prefix",
      prefix,
      "--no-audit",
      "--no-fund",
      "--loglevel=error",
      ...(offline ? ["--offline"] : []),
      path.join(npmDir, main),
      path.join(npmDir, platformPackage),
    ],
    stdout: "inherit",
    stderr: "inherit",
  })
  if ((await install.exited) !== 0) fail("npm install from the tarballs failed")

  const bin = path.join(prefix, "node_modules", ".bin", process.platform === "win32" ? "nautacode.cmd" : "nautacode")
  const version = Bun.spawnSync({ cmd: [bin, "--version"], stdout: "pipe", stderr: "pipe" })
  if (version.exitCode !== 0) fail(`nautacode --version exited ${version.exitCode}: ${version.stderr.toString()}`)
  const reported = version.stdout.toString().trim()
  const expected = JSON.parse(await readFile(path.join(prefix, "node_modules", "@nautacloud", "nautacode", "package.json"), "utf8")).version
  if (reported !== `nautacode v${expected}`) fail(`nautacode --version printed "${reported}", expected "nautacode v${expected}"`)
  console.log(`ok: installed nautacode ${reported} for ${target} and it runs`)

  const help = Bun.spawnSync({ cmd: [bin, "--help"], stdout: "pipe", stderr: "pipe" })
  const text = help.stdout.toString()
  if (help.exitCode !== 0 || !text.includes("NautaCode")) fail("nautacode --help did not run or does not say NautaCode")
  if (/opencode/i.test(text)) fail("nautacode --help still mentions OpenCode")
  console.log("ok: --help runs, says NautaCode and does not mention OpenCode")

  const doctor = Bun.spawnSync({ cmd: [bin, "doctor"], stdout: "pipe", stderr: "pipe" })
  if (doctor.exitCode !== 0) fail(`nautacode doctor failed:\n${doctor.stdout.toString()}`)
  console.log("ok: nautacode doctor runs")
} finally {
  await rm(prefix, { recursive: true, force: true })
}
