# The bundled model catalog snapshot / La lista de modelos incluida

`packages/core/src/models-dev/snapshot.txt` is the model catalog NautaCode ships so it works offline (see `docs/outbound-traffic.md`). It is a single 10.5 MB JSON line, refreshed by `packages/core/script/update-models-snapshot.ts`. NC-039 asked whether it should stop being versioned or be made cheap to update.

## Measured cost in git (2026-12-21)

| | |
|---|---|
| Revisions in history | 77 |
| Total uncompressed | 443.6 MB |
| **On disk in the pack** | **14.4 MB**, an average of **about 191 KB per revision** |
| Working tree | 10.5 MB (what `gzip` brings to about 0.6 MB, but a clone already stores it compressed) |

Measured with `git rev-list --objects --all -- <path>` piped to `git cat-file --batch-check='%(objectsize:disk)'`. The catalog is repetitive, so git's delta compression stores each update as roughly 2% of its raw size. **An update therefore adds about 0.2 MB to a clone, not 10 MB.** The 10 MB figure in the original issue is the size of the file, not of its history cost.

## Decision

**Keep it versioned, as is.** Compressing it in the repository or moving it out would change how the build imports it (`bundled.ts` imports it as text), would make a diff of an update unreadable, and would save about 0.2 MB per refresh. That is not worth the risk to the offline guarantee.

To keep history from growing faster than that:

- Refresh it **at most once per release**, not on every upstream change, and in its own commit (`chore(core): refresh the model catalog snapshot`), so it is easy to find and to drop from a bisect.
- Do not reformat the file. A change in whitespace or key order makes git store a whole new copy (about 600 KB compressed instead of 190 KB).
- The CI large-file check already lists the file in `.github/large-files-allowlist.txt`; do not add other files of that size.

What this does **not** measure: the cost for someone who clones the repository from GitHub (packs can differ from a local repository's), and the download size of an npm package, which bundles a compiled form (see `packages/cli/script/build.ts`).
