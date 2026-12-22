export * as TransferEvent from "./transfer-event.js"

import { Schema } from "effect"
import { Event } from "./event.js"

// The payload bytes a session has sent to and received from remote hosts, as NautaCode counts them (NC-012, NC-024).
// They are request and response body bytes after decompression: not the wire size and not what a carrier bills.
// Published at most about once a second per session while traffic flows, never as a poll.
export const Updated = Event.ephemeral({
  type: "transfer.updated",
  schema: {
    sessionID: Schema.String,
    requests: Schema.Int,
    sent: Schema.Number,
    received: Schema.Number,
    /** Requests whose body size was unknown, so their bytes are missing from `sent`. */
    unmeasured: Schema.Int,
    /** Possible secrets hidden from requests before they left the machine (NC-027); zero unless redaction is on. */
    redacted: Schema.Int,
    /** How many of each kind of secret were hidden (names such as `jwt`, never values); absent when none. */
    redactedKinds: Schema.optional(Schema.Record(Schema.String, Schema.Int)),
  },
})

export const Definitions = Event.inventory(Updated)
