import { Effect } from "effect"
import { Commands } from "../commands"
import { Runtime } from "../../framework/runtime"

export default Runtime.handler(
  Commands.commands.uninstall,
  Effect.fn("cli.uninstall")(() => Effect.fail(new Error("NautaCode uninstall is unavailable until an independent distribution channel is verified."))),
)
