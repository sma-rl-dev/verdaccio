# Verdaccio - Deployment, Smoke, and Mutation Notes

Upstream: https://github.com/verdaccio/verdaccio (fork: https://github.com/sma-rl-dev/verdaccio)
Baseline: tag `verdaccio@9.0.0-next-9.47`, commit `37f33dc9e2809c66b179f6606bba8886160cb1d6` (branch `tester-env-baseline` carries only this tester-env tooling on top).

## Ref decision (prerelease monorepo tag)

The pinned ref is the monorepo prerelease tag `verdaccio@9.0.0-next-9.47`
(commit `37f33dc9e2809c66b179f6606bba8886160cb1d6`), not a stable release
tag: all of Verdaccio's stable tags are thin release trees that contain only
release metadata (package.json version bumps) and NOT the monorepo source -
no `packages/`, no UI, no server code - so no stable tag provides a
source-build path. The prerelease tag is the full monorepo source at the
latest `9.0.0-next-*` maintenance point, which is required for the
editable-source build gate.

## Quick Start

```bash
./tester-env/tester-env deploy   # Build image from source, start app, seed auth baseline, verify
./tester-env/tester-env seed     # Publish the deterministic package ecosystem (8 packages / 14 versions)
./tester-env/tester-env verify   # Read-only assertions: health, logins, package set, manifests
./tester-env/tester-env reset    # Remove container + data volume (keeps image)
./tester-env/tester-env stop     # Stop container, keep data volume
./tester-env/tester-env logs     # Tail container logs
./tester-env/tester-env status   # Show container status
```

All commands accept `--run-id <id>` and `--port <port>` (default host port
`4873`) for isolated parallel runs.

## Build

Single-container source build via `tester-env/Dockerfile.tester-env` (a
split-step version of the upstream root `Dockerfile`): node:26-alpine builder
with `pnpm fetch` (keyed on lockfile) -> `pnpm install --frozen-lockfile
--ignore-scripts` -> `pnpm run build` (all workspace packages incl. the web
UI) -> `pnpm --filter verdaccio --prod deploy` -> node:26-alpine runtime on
container port 4873. Build context is the repo root, so the Docker layer
cache carries progress between attempts.

The upstream `docker-compose.yaml` is deliberately NOT used: it declares the
volume `verdaccio:` but mounts `verdaccio-storage:` (known upstream mismatch
bug). `deploy` instead uses `docker build` + `docker run` with the explicit
named volume `verdaccio-data` mounted at `/verdaccio/storage`.

## Origin model (important)

The origin is the source-built image `tester-env-verdaccio:dev` (or a
content-addressed `IMAGE_TAG` set by `scripts/rl-env`), NEVER the prebuilt
`verdaccio/verdaccio` Docker Hub image - the mutation workflow requires
editable source. `deploy` seeds the committed `tester-env/htpasswd`
(`{SHA}`-pinned) into the fresh data volume as uid 10001 before the app
starts, so authentication is deterministic from the very first boot, with no
first-run signup needed. Runtime config is the read-only bind mount
`tester-env/verdaccio-config.yaml` (derived from `scripts/e2e-ui-config.yaml`
at the pinned tag).

## Config notes

`tester-env/verdaccio-config.yaml` - deterministic OFFLINE environment:

- All uplinks removed (no `registry.npmjs.org` dependency at runtime) and no
  package `proxy` entries: the registry serves only committed seed data.
- `auth.htpasswd` against the pre-seeded deterministic file, `max_users: 1000`.
- `flags.createUser: true` and `flags.changePassword: true` (kept from the
  upstream e2e-ui baseline) so signup and password-change are available as
  browser-visible smoke workflows.
- `web` UI enabled with login; storage at `/verdaccio/storage/data` on the
  named volume.

## Credentials

From committed `tester-env/htpasswd` (`{SHA}`-pinned, seeded into the volume
before first start; also listed in `tester-env/tester-env-seed.json`):

- `admin` / `verdaccio123`
- `tester` / `tester12345`
- `maya.johnson` / `maya12345`

## Seed Data

`seed` publishes the committed fixtures in `tester-env/seed-packages/` per
`tester-env/tester-env-seed.json` (single source of truth) with real npm from
the app image, attached to the app container's network stack. Harbor Dock
internal npm registry theme (port-operations platform team, matching
apps/tinyauth):

- 8 packages / 14 versions: `@harbordock/logger` (2), `@harbordock/config-loader`,
  `@harbordock/port-telemetry` (2), `harbor-request-signer` (2),
  `harbor-schedule-parser`, `harbor-ui-components` (3), `harbor-api-client` (2),
  and `harbor-legacy-uploader@0.3.0` (deprecated, visible deprecation banner).
- Published by `admin`, `tester`, and `maya.johnson` (maintainers visible on
  package detail pages).
- Idempotent: already-published versions are skipped, so `seed` is safe to
  re-run after `deploy`.

`verify` asserts read-only: `/-/ping` 200, web UI HTML, all three pinned user
logins via the npm auth API (201) plus wrong-password 401, the exact package
set (no strays), per-package versions/latest/description/maintainers/
deprecations, npm search results, and tarball downloads.

## Determinism

- Byte-deterministic tarballs: verified across two full
  reset -> deploy -> seed -> verify cycles with identical seed assertions.
- `reset` removes only this app's exact container and `verdaccio-data`
  volume (never a prune); `deploy` recreates the same state from committed
  `htpasswd`, `verdaccio-config.yaml`, and seed fixtures.
- Image name stays fixed (`tester-env-verdaccio:dev` / rl-env content tag);
  the CLI never bakes `RUN_ID` into the image name, only into
  container/volume suffixes.

## Browser Verification (2026-12-06, browser MCP at host.docker.internal:4873)

- Admin login (`admin`/`verdaccio123`) reaches the web UI package list.
- Signup workflow: new-user creation succeeds via the UI (`flags.createUser`).
- New-user login works with the created credentials.
- Seeded state visible in the UI after `seed`: package list on the home page
  (8 Harbor Dock packages), package detail pages (versions, maintainers),
  the deprecation notice on `harbor-legacy-uploader`, and package search.
- All three pinned users log in via the web UI.

## Mutation Surface

Any workspace package under `packages/` (server, UI, auth, storage) is
editable source rebuilt by `deploy`'s Docker layer cache; the UI is built from
`packages/ui-theme` / web assets in the same build. Mutants stay
browser-visible: the registry API, package pages, search, and auth flows all
render from source at the pinned tag.
