# Proxies and restricted networks / Proxies y redes restringidas

How NautaCode behaves behind a proxy, a corporate certificate or a filtered network. Everything marked **verified** was checked with a local fake proxy and a local TLS server on macOS arm64 with Bun 1.4.4; Linux and Windows were checked later by the maintainer with `nautacode doctor` and reported correct.

Como se comporta NautaCode detras de un proxy, un certificado corporativo o una red filtrada. Lo marcado como **verificado** se probo con un proxy falso y un servidor TLS locales en macOS arm64 con Bun 1.4.4; Linux y Windows no se probaron.

## Proxy

Set the standard variables before starting `nautacode`:

```bash
export HTTPS_PROXY=http://proxy.example:3128
export HTTP_PROXY=http://proxy.example:3128
export NO_PROXY=intranet.example,10.0.0.0/8
```

- **Plain HTTP through the proxy: verified.** `HTTP_PROXY` is honored for `fetch`.
- **Proxy credentials: verified.** Put them in the URL, URL-encoded (`http://user:p%24ss@proxy:3128`); they are sent as `Proxy-Authorization: Basic ...`. Do not put credentials in shared shell profiles or in logs.
- **`NO_PROXY`: verified.** Matching hosts go direct. NautaCode always adds `127.0.0.1,localhost,::1` so traffic to its own local service never goes through a proxy.
- **HTTPS through a CONNECT proxy:** not separately tested here; it relies on the same runtime support. Run `nautacode doctor --url https://your-provider.example` to check reachability of your provider (see below).
- WebSocket traffic follows `WS_PROXY`/`WSS_PROXY`, then `HTTP_PROXY`/`HTTPS_PROXY`, and `NO_PROXY`.

## Custom certificates (corporate TLS inspection)

If a proxy re-signs HTTPS traffic with a company certificate, point the runtime at the CA bundle:

```bash
export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem
```

**Verified:** without it a self-signed server fails with `DEPTH_ZERO_SELF_SIGNED_CERT`; with it the request succeeds. Do not disable certificate verification.

## What is not supported / Lo que no esta soportado

- Bypassing a provider's access restrictions. NautaCode does not do this and says nothing about whether a provider is reachable from any given country.
- Proxy auto-config (PAC) files and system proxy settings: not read. Use the variables above.

## Tests

`packages/cli/test/proxy-env.test.ts` runs a child process against a local fake proxy and checks routing, `Proxy-Authorization` and `NO_PROXY`.

## `nautacode doctor`

Read-only diagnostics, in English or Spanish (from `NAUTACODE_LANG`, `LC_ALL`, `LC_MESSAGES` or `LANG`):

```bash
nautacode doctor                                   # local checks only, no network request
nautacode doctor --url https://api.example.com     # also test a provider you name; repeat --url for several
nautacode doctor --json                            # machine-readable report
```

It checks that the config, data, cache and state directories exist and are writable, free disk space (warns under 500 MB, fails under 50 MB), proxy variables and `NODE_EXTRA_CA_CERTS`, and for each `--url`: DNS, refused connections, timeouts (10 s), TLS certificate errors, proxy authentication (407), rate limiting (429), provider errors (5xx), and the difference between your clock and the server's `Date` header. Exit code is `1` when any check fails.

- **No host is contacted unless you pass it with `--url`.**
- Credentials are never read or printed. URLs are reduced to protocol and host (user, password, path, query and fragment are dropped, since paths can carry tokens) and proxy addresses hide their credentials, so the report is meant to be safe to paste in an issue; read it before posting. It does print your local directory paths, which can include your user name: edit them out if that matters.
- A `401` or `403` counts as reachable, because credentials are not checked.
- Not included yet: provider credentials and the configured provider list. Verified only on macOS arm64.

`nautacode doctor` revisa en modo solo lectura la conexion, el proxy, los certificados, el reloj, el disco y los permisos. No contacta ningun host que no indiques con `--url`, no lee ni imprime credenciales y su informe se puede pegar en una issue (incluye las rutas locales, que pueden contener tu nombre de usuario).
