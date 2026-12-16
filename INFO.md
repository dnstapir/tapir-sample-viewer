# DNS Tapir parquet viewer (Solid)

## Security

Dependency code (Vite, Vitest, Biome and their dependencies) runs wherever you run the project. The setup limits what a compromised package can reach; these recommendations close the remaining gaps.

> **Note:** the editor-specific parts below cover VS Code only. Other editors with Dev Container support (for example JetBrains IDEs) may forward credentials differently: check their documentation, and in the container check `echo $SSH_AUTH_SOCK`, `ls /tmp/*.sock` and `cat ~/.gitconfig`.

### Where code runs

- **Dev Container**: dependency code runs only in the container. VS Code still forwards your SSH agent and keeps a connection to the host that can answer credential requests; no setting turns these off ([vscode-remote-release#11014](https://github.com/microsoft/vscode-remote-release/issues/11014)).
- **Docker, editor on the host**: the VS Code Biome extension runs Biome from `node_modules` on the host. For full isolation, keep the folder in Restricted Mode ([Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)); Biome then only runs via `check` in the container.
- **Node & pnpm**: all dependency code runs on the host with your user's access.

### VS Code user settings (Dev Container)

- *Dev › Containers: Git Credential Helper Config Location*: `none`
- *Dev › Containers: Copy Git Config*: off
- *Dev › Containers: Docker Credential Helper*: off
- *Dev › Containers: GitHub CLI Login With Token*: off

### On the host

- Push and pull on the host. The container has git (Source Control, diff, commit) but no git credentials, as long as the settings above are kept.
- Keep the SSH agent empty (`ssh-add -l`). Keys in the agent are reachable from every open Dev Container. This project uses HTTPS remotes and needs no SSH keys.
- The dev server and preview are published on `127.0.0.1` only. Do not change the ports in `compose.yaml` to `0.0.0.0`.

### GitHub

- Turn on two-factor authentication.
- Use a fine-grained token limited to the repositories you need, not a classic token.
- Protect `main`: require pull requests and the *Check* workflow.

### Dependencies

- Keep the supply-chain settings in `pnpm-workspace.yaml` (PLAN.md D14): new versions wait one day, and no package runs install scripts.
- Review `pnpm-lock.yaml` changes in every pull request.

## Local development

Choose one. `docker compose` and `podman compose` are interchangeable. The container pins Node 24 (the official image, pinned by digest) and pnpm 11.25.0, the same as CI.

> **Podman:** give the VM at least 8 GB memory (`podman machine set --memory 8192`, with the machine stopped); with the default 2 GiB the tests time out. `podman compose` and the Dev Container need a compose tool: `docker-compose` (included with Docker Desktop, or installed on its own) or `podman-compose`. Tested with `docker-compose`.

### 1. Dev Container (recommended)

- Requirements: Docker or Podman, and an editor with [Dev Containers](https://containers.dev/supporting) support. VS Code: install the [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension (`ms-vscode-remote.remote-containers`). Podman with VS Code: set `dev.containers.dockerPath` to `podman`, and restart VS Code after installing Podman so it finds the command.
- Start: open the project folder and choose *Reopen in Container*. Dev server: http://localhost:5173.
- Scripts: `<script>` in the editor's terminal.
- Security: if needed, adjust the user settings in your IDE for higher security (see [Security](#security)).

> **Note:** git is installed in the container, so Source Control shows changes and can commit. With *Copy Git Config* off, set your name and email once for this repository (in the container: `git config user.name "…"` and `git config user.email "…"`; stored in `.git/config`). Push and pull on the host.

### 2. Docker, editor on the host

- Requirements: Docker or Podman, and Node 24 and pnpm on the host (for the editor only).
- Start:
  ```bash
  pnpm install          # once: editor support (types, Biome)
  docker compose up -d  # dev server: http://localhost:5173
  docker compose down   # stop
  ```
- Scripts: `docker compose exec dev <script>`.

### 3. Node & pnpm

- Requirements: Node 24 and pnpm (any version; it switches to 11.25.0 via `packageManager` in `package.json`).
- Start: `pnpm install`, then `pnpm dev`. Dev server: http://localhost:5173.
- Scripts: `<script>`.

## Viewing the project locally

- Requirements: Docker or Podman.
- Start: `docker compose up -d`, then open http://localhost:5173 (lists the files on the server). Stop: `docker compose down`.
- Local sample files in `src/parquets/` instead of the server: open http://localhost:5173/?source=local. Works the same in all three setups; the production build ignores the parameter.
- Production build with the server files: `docker compose exec dev pnpm build`, then `docker compose exec dev pnpm preview --host 0.0.0.0` and open http://localhost:4173.

## Scripts

```
pnpm format      # Biome format + organize imports (writes files)
pnpm lint        # Biome lint
pnpm lint:fix    # Biome lint, apply safe fixes
pnpm typecheck   # TypeScript
pnpm test        # Vitest (unit, component and axe-core tests)
pnpm check       # same as CI: audit, biome ci, typecheck, tests
pnpm build       # typecheck + production build to dist/
pnpm preview     # serve dist/ on http://localhost:4173 (in the container: add --host 0.0.0.0)
```

### Before pushing

Run `pnpm format`, then `pnpm check`.

## When something changes

- `pnpm-lock.yaml` changed: `docker compose restart dev` (installs on start); on the host (alternatives 2 and 3): `pnpm install`.
- New dependency: `pnpm add <package>` (in the container or on the host); commit `package.json` and `pnpm-lock.yaml`.
- `.devcontainer/Containerfile` or `compose.yaml` changed: `docker compose down -v`, then `docker compose up -d --build` (Dev Container: *Rebuild Container*; the `node_modules` volume is recreated).
- Updating the Node image: the base image in `.devcontainer/Containerfile` is pinned by digest and gets no security fixes until the digest is updated. Get the current digest with `docker buildx imagetools inspect docker.io/library/node:24-bookworm-slim` (the first `Digest` line; Podman's `podman image inspect` shows a single-architecture digest, do not use it), replace it in `Containerfile`, rebuild, run `pnpm check`, and commit.
- Broken `node_modules` in the container: `docker compose down -v` (removes the volume), then start again.

## Known limitations (container)

- The container runs as the non-root user `node` (uid 1000). Docker Desktop and rootless Podman map its files to your user. With Docker Engine on Linux, the container can only write to the project folder if your uid is 1000.

## Data

The app loads `index.json` and the parquet files from `https://public.test.dnstapir.se/parquet-samples/`, through `src/lib/dataset.ts`. The dev server does too; opened with `?source=local` it lists the files in `src/parquets/` instead (PLAN.md D18). The tests use the local files.

Files must be **SNAPPY**-compressed (the pyarrow default) or uncompressed. Other codecs (ZSTD, GZIP, Brotli, LZ4) fail with "parquet unsupported compression codec".

## Deployment

- Every push and every pull request to `main` runs `.github/workflows/check.yaml` (the steps of `pnpm check`, plus `pnpm audit --dev` as a warning). It is not required for merging; runs from forks need maintainer approval. 
- Pushing to `main` runs `.github/workflows/deploy.yaml`: `test`, `build` (no test tooling; checks that `dist/` contains no React) and `deploy` to GitHub Pages. `base: './'` lets the build run from any sub-path.

## Project docs

- `PLAN.md` – migration plan, decisions, phases and findings
- `AGENTS.md` – conventions for contributors and coding agents

## Features

- **Table**: virtualized, lazily loaded grid (only visible rows are rendered; row groups are read on demand with HTTP range requests). Sort by clicking a header (multi-column; the *Row number* header resets to file order), hide/show and resize columns (widths are remembered per file), keyboard navigation, copy a cell with Ctrl/Cmd+C.
- **Search**: *Domain* mode follows the DNS structure (`svt`, `svt.se`, `www.svt.se`); *Columns* mode searches the chosen `label0`–`label9` columns. *Extended search* searches all files. Options take effect when you press Search or Enter. The (i) button explains the rules.
- **Metadata**, **Layout** and **Grid** views of the parquet file structure.
- Built to WCAG 2.2 AA (EU accessibility requirements, EN 301 549); see `PLAN.md` section 4.3.

## License

MIT, see `LICENSE`. Parts of the table and JSON viewer are ported from [HighTable](https://github.com/hyparam/hightable) and [hyperparam](https://github.com/hyparam/hyperparam-cli) (MIT).
