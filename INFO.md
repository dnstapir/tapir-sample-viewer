# DNS Tapir parquet viewer (Solid)

Browser viewer for DNS Tapir parquet files, built with SolidJS and hyparquet.

- **Table**: virtualized and loaded lazily with HTTP range requests. Click headers to sort (several columns; *Row number* restores file order). Hide, show and resize columns (widths are remembered per file). Keyboard navigation; Ctrl/Cmd+C copies a cell.
- **Search**: *Domain* mode follows the DNS structure (`svt`, `svt.se`, `www.svt.se`); *Columns* mode searches the chosen `label0`–`label9`. *Extended search* covers all files. The (i) button explains the rules.
- **Metadata**, **Layout** and **Grid** views of the file structure.
- WCAG 2.2 AA ([docs/accessibility.md](docs/accessibility.md)).

## Getting started

Pick one setup. All three serve the app on http://localhost:5173. The container pins Node 24 and pnpm 11.25.0, the same as CI. `podman compose` works wherever `docker compose` is used.
(For Podman, see extra [settings](#podman))


### 1. Dev Container (recommended)
Requirements:
- Docker or Podman
- IDE with [Dev Containers](https://containers.dev/supporting) support.
  - VS Code needs the [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension.

1. Open the folder and choose *Reopen in Container*.
2. Run scripts in the editor's terminal.

*git is installed in the container but no git credentials. Source Control shows changes and can commit. Push and pull on the host.*

### 2. Docker, editor on the host
Requirements:
- Docker or Podman
- Node 24 (for editing)
- pnpm (for editing)

```bash
pnpm install                       # once: types and Biome for the editor
docker compose up -d               # start
docker compose exec dev <script>  # run a script
docker compose down                # stop
```

### 3. Node and pnpm on the host
Requirements:
- Node 24
- pnpm

Run `pnpm install`, then `pnpm dev`.


## Scripts

```
pnpm dev         # dev server
pnpm format      # Biome format + organize imports (writes files)
pnpm lint        # Biome lint (lint:fix applies safe fixes)
pnpm typecheck   # TypeScript
pnpm test        # Vitest: unit, component and axe-core tests
pnpm check       # same as CI: audit, biome ci, typecheck, tests
pnpm build       # typecheck + production build to dist/
pnpm preview     # serve dist/ on http://localhost:4173 (in the container: --host 0.0.0.0)
```

Before pushing, run `pnpm format` and then `pnpm check`.


## Podman
- Give the VM at least 8 GB (`podman machine set --memory 8192` while stopped); with 2 GB the tests time out.
- Install a compose tool (`podman-compose` or `docker-compose`)

## Data

- The app loads `index.json` and the parquet files from `https://public.test.dnstapir.se/parquet-samples/`.
- To use the local samples in `src/parquets/` instead, open http://localhost:5173/?source=local. The production build ignores the parameter.
  - The tests always use the local files, don't delete the existing samples
- Files must be SNAPPY-compressed (the pyarrow default) or uncompressed. Other codecs fail with "parquet unsupported compression codec".

## When something changes

- **`pnpm-lock.yaml`**: `docker compose restart dev` (installs on start), or `pnpm install` on the host.
- **`Containerfile` or `compose.yaml`**: `docker compose down -v`, then `docker compose up -d --build` (Dev Container: *Rebuild Container*).
- **Broken `node_modules`**: `docker compose down -v`, then start again.
- **Node image security fixes**: the base image is pinned by digest, so update it yourself.
  1. Run `docker buildx imagetools inspect docker.io/library/node:24-bookworm-slim` and copy the first `Digest` (not `podman image inspect`, which shows a single-architecture digest).
  2. Replace the digest in `.devcontainer/Containerfile`.
  3. Rebuild, run `pnpm check` and commit.


## Security

Dependency code (Vite, Vitest, Biome and their dependencies) runs wherever the project runs:

- **Dev Container**: only in the container. VS Code still forwards your SSH agent and can answer credential requests from the host ([vscode-remote-release#11014](https://github.com/microsoft/vscode-remote-release/issues/11014)).
- **Docker, editor on the host**: the Biome extension runs from `node_modules` on the host. For full isolation, keep the folder in [Restricted Mode](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust).
- **Node and pnpm**: on the host, with your user's access.

### To limit what a compromised package can reach:

- In VS Code user settings, set *Dev › Containers: Git Credential Helper Config Location* to `none` and turn off *Copy Git Config*, *Docker Credential Helper* and *GitHub CLI Login With Token*. Other editors forward credentials differently: check `echo $SSH_AUTH_SOCK`, `ls /tmp/*.sock` and `cat ~/.gitconfig` in the container.
- Push and pull on the host; the container has no git credentials.
- Keep the SSH agent empty (`ssh-add -l`): the project uses HTTPS remotes.
- Keep ports in `compose.yaml` on `127.0.0.1`.
- Keep the supply-chain settings in `pnpm-workspace.yaml` (new versions wait a day, no install scripts).

## CI and deployment

- Pushes to any branch and pull requests to `main` run `check.yaml`: the `pnpm check` steps, plus `pnpm audit --dev` as a warning.
- Pushes to `main` run `deploy.yaml`: test, build and deploy to GitHub Pages.

## Project docs

- [docs/search.md](docs/search.md): search rules.
- [docs/accessibility.md](docs/accessibility.md): accessibility requirements and the VoiceOver checklist.
- [docs/backlog.md](docs/backlog.md): open questions, risks and decisions.
- [AGENTS.md](AGENTS.md): conventions for contributors and coding agents.

## License

MIT, see `LICENSE`. Parts of the table and JSON viewer are ported from [HighTable](https://github.com/hyparam/hightable) and [hyperparam](https://github.com/hyparam/hyperparam-cli) (MIT).
