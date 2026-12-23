# Installing NautaCode without a network / Instalar NautaCode sin red

NautaCode `0.1.0-rc.1` is published on npm (`@nautacloud/nautacode`), and the same files can be built by the project's `Release` workflow (or `script/pack.ts`). What was actually run: with the artifact of the dry run `0.1.0-rc.0` (CI run 50450656326) on **macOS arm64** I verified the checksum, extracted and ran the archive, installed both tarballs offline with `npm install -g --offline`, and uninstalled; the published `0.1.0-rc.1` was then installed from the registry on macOS arm64 and run. In **CI**, the npm tarballs were installed and run on Linux x64 and Windows x64. The `.tar.gz` and `.zip` archives were **not** extracted or run on Linux or Windows, and no other platform was run at all.

NautaCode `0.1.0-rc.1` esta publicado en npm (`@nautacloud/nautacode`) y los mismos archivos los genera el workflow `Release` (o `script/pack.ts`). Lo que se ejecuto de verdad: con el artefacto del ensayo `0.1.0-rc.0` en **macOS arm64** verifique el checksum, extraje y ejecute el archivo, instale los dos tarballs sin red con `npm install -g --offline` y desinstale; despues instale `0.1.0-rc.1` desde el registro en macOS arm64 y lo ejecute. En **CI** se instalaron y ejecutaron los tarballs de npm en Linux x64 y Windows x64. Los archivos `.tar.gz` y `.zip` **no** se extrajeron ni ejecutaron en Linux ni Windows, y ninguna otra plataforma se ejecuto.

Download once with a good connection, keep the files, and install from them as many times as you like, or copy them by USB or a local network.

## What to download / Que descargar

From the release (or the workflow run's `release` artifact), for **your** platform:

- `SHA256SUMS`
- **Option A (no npm needed):** `archives/nautacode-<os>-<arch>.tar.gz` (`.zip` on Windows)
- **Option B (npm):** `npm/nautacloud-nautacode-<version>.tgz` and `npm/nautacloud-nautacode-cli-<os>-<arch>-<version>.tgz`

`<os>-<arch>` is one of `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`, `windows-x64`, `windows-arm64`. Linux has `-musl` variants (Alpine) and x64 has `-baseline` variants for CPUs without AVX2; pick them if the plain one fails to start.

## 1. Verify the files / Verificar los archivos

macOS or Linux, from the folder that contains `SHA256SUMS`:

```sh
grep 'archives/nautacode-darwin-arm64' SHA256SUMS | shasum -a 256 -c -
# expected: archives/nautacode-darwin-arm64.tar.gz: OK
```

Windows (PowerShell): compare `(Get-FileHash .\nautacode-windows-x64.zip -Algorithm SHA256).Hash` with the matching line of `SHA256SUMS` (case-insensitive).

The checksums detect a corrupted or swapped download. They are **not** a signature: the files are not code-signed yet, so macOS Gatekeeper or Windows SmartScreen may warn on first run.

## 2A. Install from the archive (no npm) / Desde el archivo

```sh
mkdir -p ~/.local/bin
tar -xzf nautacode-darwin-arm64.tar.gz -C ~/.local/bin
~/.local/bin/nautacode --version   # nautacode v<version>
```

Make sure `~/.local/bin` is on your `PATH`. On Windows, unzip `nautacode-windows-x64.zip` and put `nautacode.exe` in a folder on your `PATH`.

## 2B. Install with npm, offline / Con npm, sin red

Pass both tarballs in one command so npm does not need the registry:

```sh
npm install -g --offline ./nautacloud-nautacode-<version>.tgz ./nautacloud-nautacode-cli-darwin-arm64-<version>.tgz
nautacode --version
```

**Uninstall** both packages, because you installed the platform package yourself:

```sh
npm uninstall -g @nautacloud/nautacode @nautacloud/nautacode-cli-darwin-arm64
```

(`npm uninstall -g nautacode` alone removes the command but leaves the platform package behind. This was observed.)

## 3. Check the setup / Revisar la instalacion

```sh
nautacode doctor
```

Without `--url` it makes no network request. See `docs/network.md`.

## Updates / Actualizaciones

NautaCode does not check for updates. To update, repeat these steps with the newer files.
