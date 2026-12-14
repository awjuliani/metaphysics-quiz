"""Package the reviewed static payload from the current checkout's dist/."""
import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path


FALLBACK = "847a6bd85c3c9ab8eb0acde6d1835fc97a4c7033"
FROZEN_DATE = "2026-12-13"
# Combined and protocol-specific exports from the archive and reviewed studies.
AI_FILES = {
    "data/ai-v1-original.json": "50ed185fdbe8efd38cacd12ebc60f5aed91c461bc979e7e25135ed469e92e225",
    "data/ai-v1-original.csv": "5161a5362a73a185b230508dbd0e9e921c186684c54a314a79b63db30fa42093",
    "data/ai-v1-revised.json": "e2fc1848e8cf11b6bdf7f326c8dd006fd2c3039fbe3c6aa3f20aa0e8a9723ce7",
    "data/ai-v1-revised.csv": "3c9a4842f383ff1142a67d1d915d6dfabb96ec71cd4ae860a334c494908ce87c",
    "data/ai-v1.json": "e017b30377885a6688e998f9993500baf3ba8f3e964aed6f06f8b1a8bba29fde",
    "data/ai-v1.csv": "19ddd8d53539e997564c14267acfd9800eac10680964201324d6cfefaaa51fb2",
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
    fallback = revision == FALLBACK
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
    if not fallback:
        expected.add("data/map-v1.3.json")
        expected.add("css/ai-results.css")
        expected.update(AI_FILES)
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
        elif data != git("show", f"HEAD:{name}"):
            raise SystemExit(f"Build differs from HEAD: {name}")
        files[name] = data
    if files.keys() != expected:
        raise SystemExit(f"Missing public files: {sorted(expected - files.keys())}")
    for name, sha in baseline["sha256"].items():
        if digest(files[name]) != sha:
            raise SystemExit(f"Frozen data changed: {name}")
    policy = git("show", f"{FALLBACK}:js/counting.js")
    if not fallback:
        policy = policy.replace(b"historicalAsOf: null", f"historicalAsOf: '{FROZEN_DATE}'".encode())
    if files["js/counting.js"] != policy:
        raise SystemExit("Counting policy changed. Review the release and update its manifest first.")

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
        "release": "Phase 1A fallback" if fallback else "v1.6.0 candidate",
        "revision": revision,
        "baseline": baseline["revision"],
        "questionnaire": {"version": "v1", "language": "en", "modes": ["concise", "expanded"]},
        "catalogue": {"version": "v1", "systems": 40, "dimensions": 8},
        "scoring": {"version": "v1", "distance_sha256": baseline["distance_bytes_sha256"],
                    "ties": "All systems at equal distance share rank. Round only for display."},
        "presentation": "pre-refresh joint matches" if fallback else "Emanation",
        "statistics": {"series": "legacy first matches", "historicalAsOf": None if fallback else FROZEN_DATE,
                       "submissionsEnabled": False, "recordedFirstMatches": None if fallback else 980},
        "map": {"source": "data/systems_map.json", "points": 40, "layout": "unchanged v1 coordinates"}
               if fallback else {"source": "data/map-v1.3.json", "points": 40,
                                 "layout": "neighborhood-stress-v1", "scoring": "v1"},
        "models": {"source": "data/batch_results.json", "runs": 160,
                   "original_catalogues": [baseline["archive_revision"], baseline["revision"]],
                   "protocol_ids": None},
        "archive_sha256": sha,
        "file_sha256": {name: digest(data) for name, data in files.items()},
    }
    if not fallback:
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
