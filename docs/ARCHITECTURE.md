# Architecture and boundaries

The checked-out agent runs its CLI and TUI locally. `packages/cli` starts the client, `packages/tui` renders terminal interaction, `packages/core` holds configuration, persistence, providers, and session behavior, and `packages/server` exposes the local service. The current model call still needs network access to a configured remote provider. NautaCode has no dedicated resilience backend.

NautaCode-owned user data belongs under separate `nautacode` XDG or platform directories. The fork must never migrate or overwrite an OpenCode profile automatically. Internal `@opencode/*` package imports are an upstream compatibility detail, not a storage namespace.

Connection state, bounded retries, a durable execution journal, and offline prompt admission are [planned work](../ROADMAP.md). Complete authorized local actions may continue without a provider connection only when their inputs and permissions are already known. The agent cannot generate new model decisions offline; interrupted remote output cannot be resumed exactly unless the provider supports it. An unknown remote outcome may cost money if retried.

The inherited desktop and web applications and remote machine features have not been validated for a NautaCode release. They should not be advertised as supported NautaCode surfaces yet.
