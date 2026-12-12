# Security

NautaCode is in initial development. Its agent can run local tools with the user's permissions; the current permission prompts are not a security sandbox. Treat repository content, tool output, and model responses as untrusted. Model requests go to the remote provider the user configures and are subject to that provider's data policies.

## Report a vulnerability

Please do not post vulnerabilities, credentials, private code, sensitive prompts, or personal information in public issues. Maintainers need to establish and verify a private reporting route for the NautaCode repository before release. Until then, do not send reports to the upstream project's security contacts, because they do not maintain this fork.

## Current limits

The fork has not yet completed independent CLI identity, profile isolation, or security validation. Do not use a development build against an existing OpenCode profile. Server mode should be treated as sensitive and configured with authentication before exposure to a network; its inherited environment variable and behavior must be checked as part of the bootstrap.
