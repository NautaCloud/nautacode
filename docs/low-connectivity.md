# Working on a slow or unreliable connection / Trabajar con una conexion lenta o inestable

What NautaCode does today when the network is slow, drops, or the power is cut, what you can check yourself, and what is **not** available yet. Everything in "What works today" is implemented and covered by a test or a documented measurement; the other sections say so explicitly.

Lo que NautaCode hace hoy cuando la red es lenta, se cae o se va la luz, lo que puedes revisar tu mismo y lo que **todavia no** esta disponible. Version completa en espanol: [`es/conexion-inestable.md`](es/conexion-inestable.md).

## The basic limit / El limite basico

NautaCode runs on your machine, but the **model runs remotely**. Without a connection the agent cannot decide what to do next. Nothing in NautaCode generates new decisions offline, and there is no separate offline list of prompts: a message you send is saved and retried (`docs/offline-queue.md`). What it can do is survive the interruption and pick up when the link returns.

## What works today / Lo que funciona hoy

| Situation | What NautaCode does | Details |
|---|---|---|
| The link drops during a request | Retries with backoff; if the host cannot be reached (DNS, no route) it keeps trying for up to **1 hour** (configurable up to a day) | [`docs/retries.md`](retries.md), [`docs/offline-queue.md`](offline-queue.md) |
| A retry could bill you twice | The error shown with the retry says retrying can be charged again | [`docs/retries.md`](retries.md) |
| You want to know if the provider is reachable | `nautacode doctor --url <provider>` tells DNS, refused connection, timeout, TLS, proxy, rate limit and clock problems apart | [`docs/network.md`](network.md) |
| You are behind a proxy or a company certificate | `HTTP(S)_PROXY`, `NO_PROXY` and `NODE_EXTRA_CA_CERTS` work | [`docs/network.md`](network.md) |
| A client wants to show the connection | The server event `connection.state.changed` reports `healthy`, `degraded`, `disconnected` or `recovering` per provider (no polling). The terminal UI does not show it yet | [`docs/connection-state.md`](connection-state.md) |
| The process is killed or the machine restarts mid-task | The managed server resumes the orphaned turn the next time it starts (at most 10 times per turn). A tool that was running is reported to the model as "effects unknown, check the state before repeating"; one that was still receiving its input is reported as "did not run" | [`docs/design/execution-journal.md`](design/execution-journal.md) |
| The power is cut | Commits are flushed with `synchronous = FULL` by default, so the record of what ran is kept. Configured, and checked by the maintainer against a real power cut (reported correct) | [`docs/design/execution-journal.md`](design/execution-journal.md) |
| You must install with no internet | Install from the release archive or the npm tarballs, with checksums | [`docs/install-offline.md`](install-offline.md) |
| You want to know what leaves your machine | Only requests to the provider you configured, plus anything you ask for | [`docs/outbound-traffic.md`](outbound-traffic.md) |
| NautaCode and updates | It never checks for updates; install a newer version yourself | [`docs/outbound-traffic.md`](outbound-traffic.md) |

## Troubleshooting / Solucion de problemas

Run `nautacode doctor --url https://your-provider.example` first. It prints `[ok]`, `[warn]` or `[FAIL]` per check, in English or Spanish (from `LANG`).

| You see | Likely cause | Try |
|---|---|---|
| `the name could not be resolved (DNS)` | No internet, a wrong host, or a proxy that is not reachable | Check the connection and the host spelling; if `HTTPS_PROXY` is set, check the proxy and `NO_PROXY` |
| `connection refused` | Nothing listens there, or a firewall blocks it | Check the URL and port |
| `no answer within 10 s` | The link is very slow or blocked | Try again later; check any proxy |
| `the TLS certificate was not accepted` | A company proxy re-signs HTTPS, or the system clock is wrong | Set `NODE_EXTRA_CA_CERTS` to the company CA file; fix the date and time. Never disable verification |
| `the proxy requires authentication` (407) | The proxy needs credentials | Put them in the proxy URL: `http://user:password@host:port` |
| `reachable but rate limited` (429) | The provider is throttling you | Wait; repeated retries can cost money |
| `The system clock differs from the server` | Wrong date or time | Fix the clock: it breaks TLS and sign-in |
| `Only N MB free` | Low disk | Free space before long tasks; sessions need it |
| An agent step says a tool's effects are unknown | The process stopped while it ran | Look at the files and processes it touches before asking for it again |

## Privacy when you ask for help / Privacidad al pedir ayuda

The `doctor` report reduces URLs to protocol and host and never reads credentials, but it prints your local folder paths, which can contain your user name. Read it before pasting it in an issue.

## Planned, not available / Planificado, no disponible

Do not rely on these: resuming an interrupted model response from where it stopped (#7; a cut answer starts again, `docs/interrupted-responses.md`), a file-by-file check that your message is still current after an outage (#8; there is a reminder and an optional pause, `docs/offline-queue.md`), running tools offline without the model (#11, decided against for v1, `docs/offline-batch.md`), credit and plan display (#3, needs the NautaCloud API), prompt caching accounting (#15), a complete Spanish interface (#17, #32; only part is translated, `docs/language.md`), and update checks (#26, `docs/updates.md`). Already available, each with its own page: data meter and pause (`docs/transfer.md`, `docs/budgets.md`), task budgets, cost question, secret hiding (`docs/secrets.md`), and the question before repeating an interrupted command.
