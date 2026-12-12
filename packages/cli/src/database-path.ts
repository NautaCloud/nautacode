import path from "node:path"
import { OPENCODE_CHANNEL } from "./version"

export function databasePath(data: string) {
  const filename =
    process.env.NAUTACODE_DB ??
    (["latest", "dev", "beta", "next", "prod"].includes(OPENCODE_CHANNEL) ||
    process.env.NAUTACODE_DISABLE_CHANNEL_DB === "1" ||
    process.env.NAUTACODE_DISABLE_CHANNEL_DB === "true"
      ? "nautacode.db"
      : `nautacode-${OPENCODE_CHANNEL.replace(/[^a-zA-Z0-9._-]/g, "-")}.db`)
  return filename === ":memory:" ? filename : path.resolve(data, filename)
}
