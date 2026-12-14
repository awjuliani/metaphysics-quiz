"""Package the reviewed static payload from the current checkout's dist/."""
import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path


FIRST_MATCHES = "data/first-matches-v1.json"
FIRST_MATCHES_SHA256 = "ade61f633133ec4b4ec5ded3bd8001f50f235771b64239ba6bb004b4064b6ae7"
FROZEN_DATE = "2026-12-13"
# Combined and protocol-specific exports from the archive and reviewed studies.
AI_FILES = {
    "data/ai-v1-original.json": "50ed185fdbe8efd38cacd12ebc60f5aed91c461bc979e7e25135ed469e92e225",
    "data/ai-v1-original.csv": "5161a5362a73a185b230508dbd0e9e921c186684c54a314a79b63db30fa42093",
    "data/ai-v1-revised.json": "921763f3fff4d417eae06e1caa9ba7ce923dc8bdfe5868c7981ede930546a609",
    "data/ai-v1-revised.csv": "82119350fc35cee17492b2218457b2b991e2bdaffdcec6f831ce787a0940bdb3",
    "data/ai-v1.json": "1769ab394b663368bb7b08ed8290d84e951958447e68fa05ca29d1bc0b315e09",
    "data/ai-v1.csv": "3a4174969e907cab901099d8cb6ceefbd107a86bc8c0074a1e2803df51fb8e86",
}


def git(*args):
    return subprocess.check_output(["git", *args])


def digest(data):
    return hashlib.sha256(data).hexdigest()


def package():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expected-sha256", help="Require the exact reviewed ZIP digest")
    args = parser.parse_args()
    revision = git("rev-parse", "HEAD").decode().strip()
    release = json.loads(git("show", "HEAD:release.json"))
    version = release["version"]
    api = release["communityApi"]
    if api != "https://leaderboard-736259782868.us-central1.run.app/v1":
        raise SystemExit("Unreviewed community service.")
    baseline = json.loads(git("show", "HEAD:docs/review-2026/v1-baseline.json"))
    dist = Path("dist")
    if dist.is_symlink() or not dist.is_dir():
        raise SystemExit("Build a fresh dist/ first.")

    # Check the output of the allowlist build against committed bytes, including all data.
    names = git("ls-tree", "-r", "--name-only", "HEAD").decode().splitlines()
    expected = {name for name in names if
                ("/" not in name and name.endswith(".html")) or
                (name.startswith("js/") and name.endswith(".js")) or
                name in ("css/style.css", "orbit.svg") or name in baseline["sha256"]}
    expected.update((FIRST_MATCHES, "data/map-v1.3.json", "data/editorial-v1.9.json", "css/ai-results.css", *AI_FILES))
    files = {}
    for path in sorted(dist.rglob("*")):
        if path.is_symlink():
            raise SystemExit(f"Unexpected symlink: {path}")
        if path.is_dir():
            continue
        name = path.relative_to(dist).as_posix()
        if name not in expected or not path.is_file() or path.stat().st_nlink != 1:
            raise SystemExit(f"Unexpected build output: {path}")
        data = path.read_bytes()
        if name in AI_FILES:
            if digest(data) != AI_FILES[name]:
                raise SystemExit(f"Unexpected AI report digest: {name}")
        else:
            source = git("show", f"HEAD:{name}")
            if name.endswith(".html") or name == "js/contribute.js":
                source = source.replace(b"__SITE_VERSION__", version.encode("ascii"))
            if name.endswith(".html"):
                marker = f'<meta name="community-api" content="{api}">'.encode("ascii")
                source = source.replace(b"</head>", marker + b"</head>")
                if data.count(b'name="community-api"') != 1:
                    raise SystemExit(f"Missing or ambiguous community endpoint: {name}")
            if data != source:
                raise SystemExit(f"Build differs from HEAD: {name}")
        files[name] = data
    if files.keys() != expected:
        raise SystemExit(f"Missing public files: {sorted(expected - files.keys())}")
    for name, sha in baseline["sha256"].items():
        if digest(files[name]) != sha:
            raise SystemExit(f"Frozen data changed: {name}")
    if digest(files[FIRST_MATCHES]) != FIRST_MATCHES_SHA256:
        raise SystemExit("Historical first matches differ from the verified archive.")

    out = Path("release-artifacts") / revision[:12]
    out.mkdir(parents=True, exist_ok=True)
    archive = out / "site.zip"
    # Fixed timestamps, order and permissions keep the digest portable across runners.
    with zipfile.ZipFile(archive, "w") as site:
        for name, data in files.items():
            entry = zipfile.ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            site.writestr(entry, data)
    sha = digest(archive.read_bytes())
    if args.expected_sha256 is not None and sha != args.expected_sha256:
        raise SystemExit("Payload does not match the reviewed ZIP digest.")
    manifest = {
        "release": f"v{version} candidate",
        "revision": revision,
        "baseline": baseline["revision"],
        "questionnaire": {"version": "v1", "language": "en", "modes": ["concise", "expanded"]},
        "catalogue": {"version": "v1", "systems": 40, "dimensions": 8},
        "scoring": {"version": "v1", "distance_sha256": baseline["distance_bytes_sha256"],
                    "ties": "All systems at equal distance share rank. Round only for display."},
        "presentation": "Emanation",
        "statistics": {"fallback": FIRST_MATCHES, "series": "community-v1", "historicalAsOf": FROZEN_DATE,
                       "api": api, "participation": "default-on, opt-out", "writeControl": "service",
                       "recordedFirstMatches": 980},
        "map": {"source": "data/map-v1.3.json", "points": 40,
                "layout": "neighborhood-stress-v1", "scoring": "v1"},
        "models": {"source": "data/batch_results.json",
                   "original_catalogues": [baseline["archive_revision"], baseline["revision"]]},
        "archive_sha256": sha,
        "file_sha256": {name: digest(data) for name, data in files.items()},
    }
    report = json.loads(files["data/ai-v1.json"])
    manifest["models"].update({
        "report": "data/ai-v1.json", "csv": "data/ai-v1.csv", "schema": report["schema"],
        "common_catalogue": report["commonCatalogue"], "verification": report["archiveVerification"],
        "versions": [model["version"] for model in report["models"]],
        "runs": sum(len(s["runs"]) for s in report["series"]),
        "protocol_ids": sorted({s["protocol"] for s in report["series"] if s["protocol"]}),
        "recorded_studies": sorted({s["study"] for s in report["series"] if s["origin"] == "recorded"}),
    })
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{archive} ({len(files)} files) SHA-256 {sha}")


if __name__ == "__main__":
    package()
