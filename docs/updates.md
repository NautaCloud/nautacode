# Updating NautaCode / Actualizar NautaCode

Decision for v1 (NC-023), recorded 2026-12-22: **NautaCode does not update itself and does not check for updates.** There is no verified update channel yet, so the built-in updater is inert (`docs/outbound-traffic.md`) and no request is made to look for a newer version.

To update, use npm, when you choose and on a connection you can afford:

```bash
npm install -g @nautacloud/nautacode@latest
```

(`npm update -g @nautacloud/nautacode` should do the same. The first install from the registry was run on macOS arm64 with `0.1.0-rc.1`; updating from one published version to the next has not been run yet, because there is only one version.) The download is the platform package, about 57 MB on macOS arm64 (`docs/size.md`). npm resumes nothing: if the download is cut, run it again. For a machine without internet, copy the `.tgz` files or the archive from another machine (`docs/install-offline.md`) and check them against `SHA256SUMS`.

Not done, on purpose: update checks, delta or resumable updates, and automatic installs. They need a channel that is verified and cheap to query, which does not exist in v1.

NautaCode no se actualiza solo ni busca actualizaciones. Para actualizar: `npm install -g @nautacloud/nautacode@latest`, cuando tu quieras. Si la descarga se corta, vuelve a ejecutarlo.
