import { AppArchive } from "../src/app-archive"

// NautaCode ships no web UI, so the embedded archive is always empty.
export async function buildAppArchive(_channel: string, _version: string, _options?: { skipBuild?: boolean }) {
  return AppArchive.encode([])
}
