# Hiding secrets from the provider / Ocultar secretos al proveedor

**Best effort, off by default, not a security control.** With `NAUTACODE_REDACT_SECRETS=1` NautaCode looks in each request to a model provider for credentials in well-known formats and replaces them with `[REDACTED:<kind>]` before the request leaves your machine (NC-027).

Mejor esfuerzo, apagado por defecto, no es un control de seguridad. Con `NAUTACODE_REDACT_SECRETS=1`, NautaCode busca en cada solicitud al proveedor credenciales de formatos conocidos y las reemplaza por `[REDACTED:<tipo>]` antes de que salgan de tu maquina.

```bash
NAUTACODE_REDACT_SECRETS=1 nautacode
```

The variable must be set for the process that runs the background server; see `docs/budgets.md` for `nautacode service set env`. When it is on, the terminal UI shows `Secret hiding is on: N possible secrets hidden from the provider so far (best effort).` so you can tell it is active.

## What it recognizes / Que reconoce

AWS access key ids (`AKIA…`, `ASIA…`), GitHub tokens (`ghp_…` and friends, `github_pat_…`), Slack tokens (`xox…`), Google API keys (`AIza…`), Anthropic keys (`sk-ant-…`), OpenAI keys (`sk-…`, `sk-proj-…`), Stripe keys (`sk_live_…`, `rk_test_…`), GitLab personal access tokens (`glpat-…`), npm tokens (`npm_…`), JSON Web Tokens (three `eyJ…` segments) and PEM private key blocks. Each pattern needs a distinctive prefix and length, so ordinary text is left alone: the tests check that `sk-learn`, git hashes, UUIDs, base64 image data, certificates and `password = hunter2` are **not** touched.

## What it does not do / Lo que no hace

- **It misses secrets without a recognizable format**: a database password in a config file, an internal token, a password in a URL. Generic `password=` or `token=` assignments are deliberately not matched, because they would also hide ordinary code. For values you know, use the environment-secret feature, which hides the exact registered values.
- **It only touches requests to model providers** (those that carry the session header). MCP servers, web fetch and sign-in requests are not changed: a key you pass to an MCP tool on purpose must arrive intact.
- **The secret is still on your computer.** Files, tool output on screen and the saved session history keep the original; only the copy sent to the provider is redacted. Anything the provider already received earlier is not recalled.
- **The model sees `[REDACTED:…]`**, so a task that needs the real value (for example, editing the line that holds a key) may fail or behave differently.
- If redaction itself fails, the request is **not sent**; it never goes out unredacted. A failure only in the counter is ignored.
- It does not log what it found: the screen shows a count and, when any were hidden, how many of each kind (`aws-access-key ×3, jwt ×1`), never a value, and nothing is written to logs. The kinds are counted per session in this process, so they restart with it.
- "Ignored files" (never sending the contents of chosen files) is not implemented.

## Tests / Pruebas

`packages/util/src/secrets.test.ts` (27): each detector, repeated and multi-line matches, the near misses above, JSON stays valid, a body with nothing to hide is sent byte for byte, string and byte bodies, requests without the session header untouched, one call to `fetch`, a throwing counter, failing closed, and the real global fetch with and without the variable. Tests build their fake keys at run time so no key-shaped text sits in the repository. `packages/tui/test/util/transfer-notice.test.ts` and a render test cover the screen line.

## Turning off a detector that gets it wrong / Apagar un detector que se equivoca

`NAUTACODE_REDACT_SKIP=jwt,openai-key` (comma-separated kinds, case-insensitive) switches off the detectors of those kinds while the rest stay on. Use it when a kind keeps hiding text that is not a secret. The kinds are `aws-access-key`, `github-token`, `slack-token`, `google-api-key`, `anthropic-key`, `openai-key`, `stripe-key`, `gitlab-token`, `npm-token`, `jwt` and `private-key`; a name that is not one of them is ignored, so a typo does not change anything. Set it where the server runs, like the other variables. It does not add detectors: custom patterns are not supported, because a user-written pattern can freeze the process.

Still not done: a longer list of protected file names (see below). `packages/util/src/secrets.test.ts` covers the skip list.

## Files with secrets / Archivos con secretos

By default the read tool **asks** before reading `.env` and `.env.*` files (`.env.example` is allowed), so their contents do not reach the model without your yes (`packages/core/src/plugin/agent.ts`). That rule is separate from the redaction above and works with it switched off. Limits:

- A blanket `"permission": "allow"` or `--auto` removes that question; a rule you write can too.
- It covers the read tool only. A shell command such as `cat .env` is judged as a shell command, not as a read of that file, and redaction (when on) only finds well-known formats in it.
- No other file name (`credentials.json`, `id_rsa`, `*.pem`) is protected by name. A private key *is* found by content when redaction is on.

If you need more files protected, add `read` rules for them in your permission settings; NautaCode does not ship a longer list.
