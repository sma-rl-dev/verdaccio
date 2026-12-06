#!/usr/bin/env node
'use strict';

/**
 * Deterministic seed publisher for the Verdaccio tester-env.
 *
 * Runs INSIDE the app image (node available, same network as the registry),
 * with the tester-env directory mounted read-only at /seed. It reads
 * tester-env-seed.json as the single source of truth and, in the manifest
 * order:
 *
 *   1. logs each pinned user in once (npm auth API) to obtain a token,
 *   2. for every package version: skips it if already published (idempotent),
 *      otherwise copies the fixture to a scratch dir, pins every file mtime
 *      to FIXED_MTIME (byte-identical tarballs across resets) and publishes
 *      with real `npm publish` as the package's designated publisher,
 *   3. applies `npm deprecate` for the manifest deprecations,
 *   4. self-asserts the resulting registry state.
 *
 * Exit 0 + a per-package summary on success; exit 1 with a clear error
 * otherwise.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REGISTRY = process.env.SEED_REGISTRY || 'http://localhost:4873';
const SEED_DIR = process.env.SEED_DIR || '/seed';
const SCRATCH = '/tmp/seed-publish';
// Fixed fixture mtime: makes npm pack output byte-identical across resets.
const FIXED_MTIME = new Date('2026-11-12T00:00:00.000Z');

const manifest = JSON.parse(
  fs.readFileSync(path.join(SEED_DIR, 'tester-env-seed.json'), 'utf8')
);

function fail(message) {
  console.error(`seed ERROR: ${message}`);
  process.exit(1);
}

function encodedName(name) {
  return name.replace('/', '%2f');
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => null);
  return { status: response.status, body };
}

async function login(user, password) {
  // npm auth login: PUT /-/user/org.couchdb.user:<name> WITH basic auth
  // returns 201 + { token } (without basic auth it is a signup request).
  const { status, body } = await fetchJson(
    `${REGISTRY}/-/user/org.couchdb.user:${user}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${user}:${password}`).toString('base64'),
      },
      body: JSON.stringify({
        name: user,
        password,
        type: 'user',
        roles: [],
        date: '2026-11-12T00:00:00.000Z',
      }),
    }
  );
  if (status !== 201 || !body || !body.token) {
    fail(`login as '${user}' returned HTTP ${status}: ${JSON.stringify(body)}`);
  }
  return body.token;
}

function npmrcFor(user, token) {
  const file = path.join(SCRATCH, `npmrc-${user}`);
  fs.writeFileSync(
    file,
    `registry=${REGISTRY}/\n//${new URL(REGISTRY).host}/:_authToken=${token}\n`,
    'utf8'
  );
  return file;
}

function copyFixture(name, version) {
  const source = path.join(SEED_DIR, 'seed-packages', name, version);
  if (!fs.existsSync(path.join(source, 'package.json'))) {
    fail(`fixture missing: seed-packages/${name}/${version}/package.json`);
  }
  const target = path.join(SCRATCH, 'pkg', name, version);
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  fs.cpSync(source, target, { recursive: true });
  // Pin mtimes so the packed tarball is byte-identical on every reset.
  const pin = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const entryPath = path.join(dir, entry.name);
      if (entry.isDirectory()) pin(entryPath);
      else fs.utimesSync(entryPath, FIXED_MTIME, FIXED_MTIME);
    }
  };
  pin(target);
  return target;
}

function checkFixtureMatchesManifest(fixtureDir, expected) {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(fixtureDir, 'package.json'), 'utf8')
  );
  if (pkg.name !== expected.name || pkg.version !== expected.version) {
    fail(
      `fixture ${expected.name}@${expected.version} declares ${pkg.name}@${pkg.version}`
    );
  }
  if (pkg.description !== expected.description) {
    fail(
      `fixture ${expected.name}@${expected.version} description drifts from tester-env-seed.json`
    );
  }
}

async function versionExists(name, version) {
  const { status } = await fetchJson(
    `${REGISTRY}/${encodedName(name)}/${version}`
  );
  return status === 200;
}

function npmPublish(cwd, userconfig) {
  const output = execFileSync(
    'npm',
    ['publish', `--registry=${REGISTRY}`, `--userconfig=${userconfig}`, '--silent'],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  return output.trim();
}

function npmDeprecate(spec, message, userconfig) {
  execFileSync(
    'npm',
    [
      'deprecate',
      spec,
      message,
      `--registry=${REGISTRY}`,
      `--userconfig=${userconfig}`,
      '--silent',
    ],
    { cwd: SCRATCH, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
}

async function main() {
  fs.rmSync(path.join(SCRATCH, 'pkg'), { recursive: true, force: true });
  fs.mkdirSync(SCRATCH, { recursive: true });

  console.log(`==> seed: registry ${REGISTRY}, manifest ${manifest.packages.length} packages`);

  // 1. One token per pinned user; first publisher of a package becomes its
  //    registry owner (visible maintainer in the web UI).
  const npmrc = {};
  for (const [user, info] of Object.entries(manifest.users)) {
    npmrc[user] = npmrcFor(user, await login(user, info.password));
  }
  console.log(`==> seed: logged in ${Object.keys(npmrc).length} pinned users`);

  // 2. Publish every version in manifest order (skip existing = idempotent).
  let published = 0;
  let skipped = 0;
  for (const expected of manifest.packages) {
    for (const versionInfo of expected.versions) {
      const spec = `${expected.name}@${versionInfo.version}`;
      if (await versionExists(expected.name, versionInfo.version)) {
        skipped += 1;
        console.log(`    ${spec} already published (skip)`);
        continue;
      }
      const fixtureDir = copyFixture(expected.name, versionInfo.version);
      checkFixtureMatchesManifest(fixtureDir, {
        name: expected.name,
        version: versionInfo.version,
        description: versionInfo.description,
      });
      npmPublish(fixtureDir, npmrc[expected.publisher]);
      published += 1;
      console.log(`    + ${spec} (as ${expected.publisher})`);
    }
  }
  console.log(`==> seed: published ${published} versions, skipped ${skipped} existing`);

  // 3. Deprecations (idempotent: skipped when the message already matches).
  for (const dep of manifest.deprecations || []) {
    const { body } = await fetchJson(
      `${REGISTRY}/${encodedName(dep.package)}`
    );
    const current = body && body.versions && body.versions[dep.version];
    if (current && current.deprecated === dep.message) {
      console.log(`    ${dep.package}@${dep.version} already deprecated (skip)`);
      continue;
    }
    npmDeprecate(`${dep.package}@${dep.version}`, dep.message, npmrc.admin);
    console.log(`    ! deprecated ${dep.package}@${dep.version}`);
  }

  // 4. Self-assert the resulting registry state (verify repeats this on the
  //    host, read-only).
  let versionsTotal = 0;
  for (const expected of manifest.packages) {
    const { status, body } = await fetchJson(
      `${REGISTRY}/${encodedName(expected.name)}`
    );
    if (status !== 200 || !body || !body.versions) {
      fail(`manifest fetch for ${expected.name} returned HTTP ${status}`);
    }
    const actual = Object.keys(body.versions);
    const wanted = expected.versions.map((v) => v.version);
    const missing = wanted.filter((v) => !actual.includes(v));
    const extra = actual.filter((v) => !wanted.includes(v));
    if (missing.length || extra.length) {
      fail(
        `${expected.name} versions ${JSON.stringify(actual)} != ${JSON.stringify(wanted)}`
      );
    }
    const latest = wanted[wanted.length - 1];
    if (body['dist-tags'].latest !== latest) {
      fail(`${expected.name} dist-tags.latest=${body['dist-tags'].latest}, want ${latest}`);
    }
    const owners = (body.maintainers || []).map((m) => m.name);
    if (!owners.includes(expected.publisher)) {
      fail(`${expected.name} maintainers ${JSON.stringify(owners)} do not include ${expected.publisher}`);
    }
    versionsTotal += wanted.length;
  }
  for (const dep of manifest.deprecations || []) {
    const { body } = await fetchJson(`${REGISTRY}/${encodedName(dep.package)}`);
    const deprecated = body.versions[dep.version].deprecated;
    if (deprecated !== dep.message) {
      fail(`${dep.package}@${dep.version}.deprecated=${JSON.stringify(deprecated)}`);
    }
  }
  console.log(
    `==> seed: OK — ${manifest.packages.length} packages / ${versionsTotal} versions match the manifest`
  );
}

main().catch((error) => fail(error && error.stack ? error.stack : String(error)));
