# AGENTS.md

`tapir-hyparquet-solid`: a DNS Tapir parquet viewer in SolidJS + hyparquet, ported from the React app in `../tapir-hyparquet/`. This file holds only what code, `package.json` and `biome.json` do not show.

## Docs

- [docs/search.md](docs/search.md) (search rules) and [docs/accessibility.md](docs/accessibility.md) (WCAG requirements, VoiceOver checklist): read the one a task touches.
- [docs/backlog.md](docs/backlog.md): open questions, risks and decisions (D-numbers).
- `../tapir-hyparquet/` is the read-only reference for feature parity.

## Working agreement

These refine the user's global instructions.

- Explain every change briefly: why, and what changed in which files.
- Ask before deleting or moving files, git history operations, pushing, and package changes (`pnpm add`/`update`, version bumps, lockfile, `overrides`). `.claude/settings.json` enforces the common cases; the rule covers the rest.
- Ask when a requirement is unclear or a decision is needed, and record the answer in `docs/backlog.md`.
- Cite sources (docs, npm registry, file paths); verify versions and APIs instead of relying on memory.

## Local environment

Dev Container, Docker with the editor on the host, or Node 24 + pnpm on the host ([INFO.md](INFO.md), D19). `podman compose` = `docker compose`.

- Prefer the container (Node 24, pnpm 11.25.0, as in CI): `docker compose up -d` (http://localhost:5173), then `docker compose exec dev pnpm <script>`, or `pnpm <script>` in a Dev Container terminal.
- On the host, `pnpm` switches to 11.25.0 via `packageManager`; Node must be 24.
- git in the container has no credentials: push and pull on the host.
- Keep Node/pnpm versions in step across `.devcontainer/Containerfile`, `check.yaml`, `deploy.yaml` and `packageManager`. Update the base image tag and digest together (`docker buildx imagetools inspect docker.io/library/node:<tag>`, top `Digest`), then rebuild and run `check`.

Done means `pnpm format` and `pnpm check` (same steps as CI) pass.

## Constraints

- No React, even transitively. Used parts of `hyperparam` and `hightable` are ported into `src/components/` and `src/lib/` (D16); `deploy.yaml` fails if React reaches `dist/`.
- Caret ranges; always commit `pnpm-lock.yaml` (D6).
- Keep `autoInstallPeers: false`; otherwise pnpm installs `@solidjs/router`.
- TypeScript 7 is a separate step (D13).
- WCAG 2.2 AA per [docs/accessibility.md](docs/accessibility.md) for every component.
- All parquet access goes through `src/lib/dataset.ts` (D11); `src/parquets/` only with `?source=local` in dev (D18).
- Parquet must be SNAPPY or uncompressed; no `hyparquet-compressors` (D15).
- Keep Vite `base: './'` for the GitHub Pages sub-path.

## Code

- Parquet and byte-layout logic: pure functions in `src/lib/` with unit tests; components only render.
- Data access through the `DataFrame` contract (`src/lib/dataframe.ts`), wrapped by `sortableDataFrame`.
- Read rows lazily per row-group chunk: files have 100k+ rows.
- INT64 is `bigint` and TIMESTAMP is `Date`: use hyparquet `toJson` or `src/lib/format.ts`, not `JSON.stringify`. `Number()` on `bigint` only below `Number.MAX_SAFE_INTEGER`.
- Domain labels are reversed (`label0` = TLD, `label1` = name). Change search rules only with a recorded decision.
- `function` declarations for top-level functions and components; arrow functions for derived signals; callback refs. Comments only where code cannot explain itself, one line.
- Biome formats and lints (D12): run `pnpm format`.

## Testing

- Unit-test all of `src/lib/` with `src/parquets/`. `test/samples.ts` copies bytes into the realm's `ArrayBuffer`, since hyparquet's `instanceof` check rejects Node buffers under jsdom.
- Build expected locale strings with `toLocaleString()`.
- Search: one test per row of the `docs/search.md` example table, plus edge cases.
- Component tests (`test/*.test.tsx`) start with `// @vitest-environment jsdom` and query by role and name. Add new UI states to `test/a11y.test.tsx`.
- After UI changes, also run axe in the browser (inject `node_modules/axe-core/axe.min.js`): jsdom misses contrast and scrollable regions.
- No test file names that differ only in case (macOS, TypeScript project service).

## Security (D14)

- CSP is a `<meta>` in `index.html`: add new origins, inline scripts or `data:` URLs there and check for `securitypolicyviolation` events.
- Fonts are self-hosted in `public/fonts/`; no third-party CDNs.
- Actions use major tags from `actions/`. In `deploy.yaml`, tests run in `test` and `build` only builds.
- Keep the supply-chain settings in `pnpm-workspace.yaml`; no install scripts. Review `pnpm-lock.yaml` diffs on every dependency change.
