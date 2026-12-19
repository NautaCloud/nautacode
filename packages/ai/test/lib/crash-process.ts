/**
 * Kills a child process the moment it reports a marker, to test crash recovery deterministically (NC-016).
 *
 * The child announces a point of interest by printing a line that contains `marker` (for example right after it
 * persisted a journal entry but before it ran the tool). The harness then sends SIGKILL, which gives the child no
 * chance to flush or clean up, the same as a power loss as far as the process is concerned. It does not simulate
 * loss of data that the operating system had not yet written to disk.
 */

export type CrashResult = {
  readonly killed: boolean
  readonly stdout: string
  readonly stderr: string
  readonly exitCode: number | null
  readonly signal: string | null
}

export async function runUntilMarker(input: {
  readonly cmd: readonly string[]
  readonly marker: string
  readonly cwd?: string
  readonly env?: Readonly<Record<string, string | undefined>>
  readonly timeoutMs?: number
}): Promise<CrashResult> {
  const child = Bun.spawn({
    cmd: [...input.cmd],
    cwd: input.cwd,
    env: { ...process.env, ...input.env },
    stdout: "pipe",
    stderr: "pipe",
  })

  let stdout = ""
  let killed = false
  const stderr = new Response(child.stderr).text()
  const timer = setTimeout(() => child.kill("SIGKILL"), input.timeoutMs ?? 30_000)

  const decoder = new TextDecoder()
  for await (const chunk of child.stdout) {
    stdout += decoder.decode(chunk, { stream: true })
    if (!killed && stdout.includes(input.marker)) {
      killed = true
      child.kill("SIGKILL")
    }
  }
  await child.exited
  clearTimeout(timer)

  return {
    killed,
    stdout,
    stderr: await stderr,
    exitCode: child.exitCode,
    signal: child.signalCode,
  }
}
