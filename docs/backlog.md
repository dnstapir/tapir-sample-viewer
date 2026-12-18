# Backlog and decisions

Record new decisions here, one row each, with the reason. The migration plan (`PLAN.md`) is in commit `96a739d`.

## Open

- [ ] Review the search help text with the client ([search.md](search.md), `SearchHelp`).
- [ ] Review with the client: in Extended search the Metadata, Layout and Grid lenses still show the selected file.
- [ ] VoiceOver re-check after the 2026-10-26 markup review: table, search landmark, Layout and Grid ([accessibility.md](accessibility.md)).

## Risks

- `parquetDataFrame` never evicts its cell cache: scrolling a very large file eventually holds every fetched cell.
- `sortableDataFrame` fetches whole columns to sort: 2.0 s for 200,000 rows (2026-10-19).
- File size comes from HEAD `Content-Length` (S3 + CloudFront hides `Content-Range` from CORS). If the server starts compressing parquet, hyparquet fails with `footer != PAR1`.

## Not planned

- HighTable's cell double-click handler.

## Decisions

| ID  | Topic                 | Decision and reason | Date       |
| --- | --------------------- | ------------------- | ---------- |
| D6  | Dependency versions   | Caret ranges; reproducibility from the committed `pnpm-lock.yaml` and `--frozen-lockfile` in CI | 2026-10    |
| D7  | Language              | Docs and UI in English, like the parquet column names | 2026-10    |
| D8  | Search                | [search.md](search.md) | 2026-10-26 |
| D10 | Accessibility         | WCAG 2.2 AA, [accessibility.md](accessibility.md) | 2026-10    |
| D11 | Data source           | `https://public.test.dnstapir.se/parquet-samples/` via `index.json`, only through `src/lib/dataset.ts` | 2026-10-26 |
| D12 | Lint and format       | Biome (`recommended` + Solid, width 120) replaces ESLint and Prettier; losing `solid/reactivity` and type-aware rules is accepted. False positives off per file in `overrides` | 2026-10-26 |
| D13 | TypeScript 7          | Upgrade from 6.x as its own step | 2026-10-26 |
| D14 | Security              | CSP `<meta>` (Pages has no custom headers); self-hosted fonts; supply-chain settings in `pnpm-workspace.yaml`; search input needs no validation (plain string comparison) | 2026-10-28 |
| D15 | Compression           | Built-in SNAPPY only, no `hyparquet-compressors`: all server files are SNAPPY and the JS decoder matched wasm | 2026-10-28 |
| D16 | `hightable`           | Removed (ships React); `dataframe.ts`, `sortableDataFrame.ts`, `stringify.ts` ported from v0.26.4 (MIT) with upstream's tests | 2026-10    |
| D17 | Large test file       | None generated: the app loads only server files, so large files are tested with those | 2026-10-28 |
| D18 | Local files in dev    | `?source=local` lists `src/parquets/` (`usesLocalFiles`); the glob is behind `import.meta.env.DEV`, so samples stay out of `dist/` | 2026-12-16 |
| D19 | Local dev environment | Dev Container, Docker, or Node 24 + pnpm on the host ([INFO.md](../INFO.md)); image pinned by digest; ports on 127.0.0.1; push from the host | 2026-12-16 |
| D20 | Agent workflow        | `AGENTS.md` holds only what code and config do not show; `.claude/settings.json` asks before risky commands and edits; `PLAN.md` split into `docs/` | 2026-12-16 |
