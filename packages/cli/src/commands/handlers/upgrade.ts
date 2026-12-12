import { Effect } from "effect"
import { Commands } from "../commands"
import { Runtime } from "../../framework/runtime"

export default Runtime.handler(
  Commands.commands.upgrade,
  Effect.fn("cli.upgrade")(() => Effect.fail(new Error("NautaCode upgrade is unavailable until an independent distribution channel is verified."))),
)
