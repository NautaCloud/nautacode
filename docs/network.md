# Proxies and restricted networks / Proxies y redes restringidas

How NautaCode behaves behind a proxy, a corporate certificate or a filtered network. Everything marked **verified** was checked with a local fake proxy and a local TLS server on macOS arm64 with Bun 1.4.4; Linux and Windows were not tested.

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
- **HTTPS through a CONNECT proxy:** not separately tested here; it relies on the same runtime support. Use `nautacode doctor` once available (NC-020) to check reachability of your provider.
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
