# Security

NautaCode is in initial development. Its agent can run local tools with the user's permissions; the current permission prompts are not a security sandbox. Treat repository content, tool output, and model responses as untrusted. Model requests go to the remote provider the user configures and are subject to that provider's data policies.

## Report a vulnerability

Please do not post vulnerabilities, credentials, private code, sensitive prompts, or personal information in public issues. Report privately through the repository's [Security tab](https://github.com/NautaCloud/nautacode/security/advisories/new) (GitHub private vulnerability reporting). Do not send reports to the upstream project's security contacts, because they do not maintain this fork.

## Current limits

The fork has not yet completed independent CLI identity, profile isolation, or security validation. Do not use a development build against an existing OpenCode profile. Server mode should be treated as sensitive and configured with authentication before exposure to a network; its inherited environment variable and behavior must be checked as part of the bootstrap.
