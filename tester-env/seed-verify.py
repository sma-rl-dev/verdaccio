#!/usr/bin/env python3
"""Read-only seed verifier for the Verdaccio tester-env.

Usage: seed-verify.py <base-url> <tester-env-seed.json>

Asserts, against the running registry only (no writes, no browser):
  1. /-/ping health is 200 and the web UI HTML is served.
  2. Every pinned user can log in via the npm auth API (201) and a wrong
     password is rejected (401).
  3. The web-UI package list endpoint returns EXACTLY the seeded package set
     (no strays, none missing).
  4. Every package manifest matches the manifest file: version set, latest
     dist-tag, latest description, publisher as maintainer, deprecation
     flags.
  5. The npm search API finds the seeded packages.
  6. Every seeded tarball downloads (200).

Prints the seeded package set (name, versions, shasums) for determinism
evidence. Exit 0 on success, 1 on the first mismatch.
"""

import base64
import json
import sys
import urllib.error
import urllib.parse
import urllib.request


def fail(message):
    print(f"verify ERROR: {message}")
    sys.exit(1)


def request(base, path, method="GET", body=None, headers=None, auth=None):
    url = base.rstrip("/") + path
    data = json.dumps(body).encode() if body is not None else None
    header = {"Accept": "application/json"}
    if data is not None:
        header["Content-Type"] = "application/json"
    if auth is not None:
        token = base64.b64encode(auth.encode()).decode()
        header["Authorization"] = f"Basic {token}"
    header.update(headers or {})
    req = urllib.request.Request(url, data=data, method=method, headers=header)
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            payload = response.read()
            return response.status, payload
    except urllib.error.HTTPError as error:
        return error.code, error.read()


def request_json(base, path, **kwargs):
    status, payload = request(base, path, **kwargs)
    try:
        return status, json.loads(payload)
    except (ValueError, UnicodeDecodeError):
        return status, None


def encoded_name(name):
    return name.replace("/", "%2f")


def main():
    if len(sys.argv) != 3:
        fail("usage: seed-verify.py <base-url> <tester-env-seed.json>")
    base, manifest_path = sys.argv[1], sys.argv[2]
    manifest = json.load(open(manifest_path, encoding="utf-8"))
    expected_packages = manifest["packages"]
    expected_names = [p["name"] for p in expected_packages]
    deprecated = {
        (d["package"], d["version"]): d["message"]
        for d in manifest.get("deprecations", [])
    }

    # 1. Health + web UI.
    status, payload = request(base, "/-/ping")
    if status != 200:
        fail(f"/-/ping returned HTTP {status} (want 200)")
    status, payload = request(base, "/")
    if status != 200 or b"erdaccio" not in payload:
        fail(f"web UI index returned HTTP {status} without Verdaccio HTML")
    print("==> verify: health 200, web UI served")

    # 2. Pinned users log in; wrong password rejected.
    for user, info in manifest["users"].items():
        status, body = request_json(
            base,
            f"/-/user/org.couchdb.user:{user}",
            method="PUT",
            body={"name": user, "password": info["password"]},
            auth=f"{user}:{info['password']}",
        )
        if status != 201 or not body or not body.get("token"):
            fail(f"login as {user} returned HTTP {status} (want 201 + token)")
    status, _ = request_json(
        base,
        "/-/user/org.couchdb.user:admin",
        method="PUT",
        body={"name": "admin", "password": "wrong-password"},
        auth="admin:wrong-password",
    )
    if status != 401:
        fail(f"wrong-password login returned HTTP {status} (want 401)")
    print(f"==> verify: {len(manifest['users'])} pinned users log in (201), wrong password 401")

    # 3. Exact package set in the web-UI list (no strays, none missing).
    status, listing = request_json(base, "/-/verdaccio/data/packages")
    if status != 200 or not isinstance(listing, list):
        fail(f"UI package list returned HTTP {status}")
    listed_names = sorted(p["name"] for p in listing)
    if listed_names != sorted(expected_names):
        fail(f"UI package list {listed_names} != expected {sorted(expected_names)}")
    print(f"==> verify: UI lists exactly the {len(expected_names)} seeded packages (no strays)")

    # 4. Per-package manifest assertions.
    summary = []
    tarball_paths = []
    versions_total = 0
    for expected in expected_packages:
        status, body = request_json(base, f"/{encoded_name(expected['name'])}")
        if status != 200 or not body or not body.get("versions"):
            fail(f"manifest for {expected['name']} returned HTTP {status}")
        wanted = [v["version"] for v in expected["versions"]]
        actual = list(body["versions"])
        if sorted(actual) != sorted(wanted):
            fail(f"{expected['name']} versions {actual} != {wanted}")
        latest = wanted[-1]
        if body["dist-tags"].get("latest") != latest:
            fail(f"{expected['name']} latest is {body['dist-tags'].get('latest')}, want {latest}")
        if body["versions"][latest].get("description") != expected["versions"][-1]["description"]:
            fail(f"{expected['name']}@{latest} description does not match the seed manifest")
        owners = [m["name"] for m in body.get("maintainers", [])]
        if owners != [expected["publisher"]]:
            fail(f"{expected['name']} maintainers {owners} != [{expected['publisher']}]")
        for version in wanted:
            manifest_version = body["versions"][version]
            want_deprecated = deprecated.get((expected["name"], version))
            got_deprecated = manifest_version.get("deprecated")
            if got_deprecated != want_deprecated:
                fail(
                    f"{expected['name']}@{version} deprecated={got_deprecated!r}, "
                    f"want {want_deprecated!r}"
                )
            # Registry-side tarball path (scoped names embed a slash in the
            # filename); fetch it verbatim in step 6.
            split = urllib.parse.urlsplit(manifest_version["dist"]["tarball"])
            tarball_paths.append(split.path + (f"?{split.query}" if split.query else ""))
        versions_total += len(wanted)
        summary.append(
            (
                expected["name"],
                [
                    (v, body["versions"][v]["dist"]["shasum"])
                    for v in wanted
                ],
            )
        )
    print(f"==> verify: {len(expected_names)} packages / {versions_total} versions match the manifest (versions, latest, description, maintainer, deprecations)")

    # 5. Search API finds the seeded ecosystem.
    status, results = request_json(base, "/-/v1/search?text=harbor&size=20")
    if status != 200 or not results:
        fail(f"search API returned HTTP {status}")
    found = sorted(obj["package"]["name"] for obj in results["objects"])
    if found != sorted(expected_names):
        fail(f"search 'harbor' returned {found}, expected all of {sorted(expected_names)}")
    print(f"==> verify: npm search 'harbor' finds all {len(expected_names)} seeded packages")

    # 6. Every seeded tarball downloads.
    for tarball_path in tarball_paths:
        status, _ = request(base, tarball_path)
        if status != 200:
            fail(f"tarball {tarball_path} returned HTTP {status} (want 200)")
    print(f"==> verify: all {versions_total} seeded tarballs download (200)")

    print("==> verify: complete")
    for name, versions in summary:
        for version, shasum in versions:
            print(f"    {name}@{version}  sha1:{shasum}")


if __name__ == "__main__":
    main()
