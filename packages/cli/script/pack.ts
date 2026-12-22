#!/usr/bin/env bun
import { $ } from "bun"
import pkg from "../package.json"
import { Script } from "@opencode/script"
import { archiveDir, npmDir } from "@opencode/script/pack"
import { createHash } from "node:crypto"
import { readdir } from "node:fs/promises"
import { chmod, mkdir, rm, utimes } from "node:fs/promises"
import path from "node:path"

// Packs the built CLI (dist/) into npm tarballs in dist/npm and standalone archives in dist/archives at
// the repository root, then writes SHA-256 checksums for both. Packages are not code-signed in the first release.
const dir = path.resolve(import.meta.dir, "..")
const root = path.join(dir, "dist")
process.chdir(dir)
await mkdir(npmDir, { recursive: true })
await mkdir(archiveDir, { recursive: true })

// NautaCode publishes one npm package, `@nautacloud/nautacode`, plus one binary package per platform. Workspace packages are
// compiled into the binary and are not published. The node-based variant is not part of the first release.
await packDistribution({
  root,
  name: "nautacode",
  packageName: "@nautacloud/nautacode",
  command: "nautacode",
  binary: "nautacode",
  packagePrefix: "@nautacloud/nautacode-cli-",
  archive: () => true,
})
await writeChecksums()

async function packDistribution(input: {
  root: string
  /** The directory name under dist/ and the base of the archive names. */
  name: string
  /** The npm package name, scoped. */
  packageName: string
  command: string
  binary: string
  packagePrefix: string
  archive: (target: string) => boolean
}) {
  const binaries: Record<string, string> = {}
  for (const filepath of new Bun.Glob("*/package.json").scanSync({ cwd: input.root })) {
    const item = await Bun.file(`${input.root}/${filepath}`).json()
    if (!item.name.startsWith(input.packagePrefix)) continue
    binaries[item.name] = item.version
  }
  console.log(input.name, "binaries", binaries)
  const versions = new Set(Object.values(binaries))
  if (versions.size > 1) throw new Error(`Binary package versions do not match for ${input.name}`)
  const version = versions.values().next().value
  if (!version) throw new Error(`No binary packages found for ${input.name}`)
  if (version !== Script.version) throw new Error(`Expected ${Script.version}, got ${version} for ${input.name}`)

  await $`mkdir -p ${input.root}/${input.name}/bin`
  await $`cp ./script/postinstall.mjs ${input.root}/${input.name}/postinstall.mjs`
  await $`cp ../../LICENSE ${input.root}/${input.name}/LICENSE`
  await Bun.file(`${input.root}/${input.name}/bin/${input.command}.exe`).write(
    [
      `echo "Error: ${input.packageName}'s postinstall script was not run." >&2`,
      'echo "" >&2',
      'echo "This occurs when installation scripts are disabled." >&2',
      `echo "Fix: run 'npm rebuild ${input.packageName}' (or reinstall without --ignore-scripts)." >&2`,
      `echo "Arreglo: ejecuta 'npm rebuild ${input.packageName}' (o reinstala sin --ignore-scripts)." >&2`,
      "exit 1",
      "",
    ].join("\n"),
  )
  await Bun.file(`${input.root}/${input.name}/package.json`).write(
    JSON.stringify(
      {
        name: input.packageName,
        bin: {
          [input.command]: `./bin/${input.command}.exe`,
        },
        scripts: { postinstall: "node ./postinstall.mjs" },
        version,
        license: pkg.license,
        description: "NautaCode: a free, MIT-licensed AI coding agent built to keep going on slow and unreliable connections.",
        homepage: "https://github.com/NautaCloud/nautacode#readme",
        bugs: { url: "https://github.com/NautaCloud/nautacode/issues" },
        repository: { type: "git", url: "git+https://github.com/NautaCloud/nautacode.git" },
        os: ["darwin", "linux", "win32"],
        cpu: ["arm64", "x64"],
        optionalDependencies: binaries,
      },
      null,
      2,
    ),
  )

  await Promise.all(Object.keys(binaries).map((name) => pack(`${input.root}/${name.replace("@nautacloud/nautacode-", "")}`)))
  await pack(`${input.root}/${input.name}`)
  await Promise.all(
    Object.keys(binaries)
      .map((name) => name.slice(input.packagePrefix.length))
      .filter(input.archive)
      .map((target) =>
        archive(
          path.join(input.root, `${input.packagePrefix.replace("@nautacloud/nautacode-", "")}${target}`, "bin"),
          target,
          input.binary,
        ),
      ),
  )
}

async function pack(directory: string) {
  if (process.platform !== "win32") await $`chmod -R 755 .`.cwd(directory)
  await $`bun pm pack --destination ${npmDir}`.cwd(directory)
}

async function archive(bin: string, target: string, binary: string) {
  const executable = `${binary}${target.startsWith("windows-") ? ".exe" : ""}`
  const source = path.join(bin, executable)
  if (!(await Bun.file(source).exists()) || !Bun.file(source).size) throw new Error(`Missing binary: ${source}`)
  // GitHub artifact downloads lose execute bits. Fixed timestamps make retries reproducible.
  await chmod(source, 0o755)
  await utimes(source, new Date("1980-01-01T00:00:00Z"), new Date("1980-01-01T00:00:00Z"))
  const extension = target.startsWith("windows-") ? "zip" : "tar.gz"
  const output = path.join(archiveDir, `${binary}-${target}.${extension}`)
  await rm(output, { force: true })
  if (extension === "tar.gz") {
    // GNU tar and bsdtar (macOS) spell the reproducibility flags differently; gzip -n drops the name and timestamp.
    const gnu = (await $`tar --version`.text()).includes("GNU")
    const flags = gnu ? ["--mtime=@0", "--owner=0", "--group=0", "--numeric-owner"] : ["--uid", "0", "--gid", "0", "--numeric-owner"]
    await $`tar ${flags} -cf - -C ${bin} ${executable} | gzip -n -9 > ${output}`
  }
  if (extension === "zip") await $`zip -X -q ${output} ${executable}`.cwd(bin)
  return output
}

/** `sha256sum`-compatible file covering every npm tarball and archive, so downloads can be verified offline. */
async function writeChecksums() {
  const lines: string[] = []
  for (const [label, directory] of [
    ["npm", npmDir],
    ["archives", archiveDir],
  ] as const) {
    for (const name of (await readdir(directory)).sort()) {
      const hash = createHash("sha256").update(new Uint8Array(await Bun.file(path.join(directory, name)).arrayBuffer()))
      lines.push(`${hash.digest("hex")}  ${label}/${name}`)
    }
  }
  const output = path.join(path.dirname(npmDir), "SHA256SUMS")
  await Bun.write(output, lines.join("\n") + "\n")
  console.log(`wrote ${output} (${lines.length} files)`)
}
