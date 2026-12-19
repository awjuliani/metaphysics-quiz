"""Package the reviewed static payload from the current checkout's dist/."""
import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory


FIRST_MATCHES = "v1/data/first-matches-v1.json"
FIRST_MATCHES_SHA256 = "ade61f633133ec4b4ec5ded3bd8001f50f235771b64239ba6bb004b4064b6ae7"
# Combined and protocol-specific exports from the archive and reviewed studies.
GENERATED_FILES = {
    "data/ai-v2.json": "3e8c43becb4aab53a53c5c1d57d073c00551e597e94d256d696403468cb0b43f",
    "data/ai-v2.csv": "b8daeefbfb91c0b9d7cdf1f12164a34d4c40457e679b7f64e018483bcc316605",
    "data/v2/map.json": "b00d3868537c78e9a6308ef83c34cfc9103b4df65b8c295502d7969b7df780b2",
    "v1/data/ai-v1.9-original.csv": "aae0cdc0e531a8495deb852b4c71b5f89404327d5a11aab3bdc9619ccc2d29ad",
    "v1/data/ai-v1.9-original.json": "20a60795012649d47d90f119225699b5d9c42ea54eff9a5a59c7d946b178c6ed",
    "v1/data/ai-v1.9-revised.csv": "da302054fe284a43ef68bc2dabf94bdb9905313499c90179353c425f136a0379",
    "v1/data/ai-v1.9-revised.json": "baa73b1cabedb6019d7cc2042304ac4b907b190d9dbcabc6f60f5adbcce660fd",
    "v1/data/ai-v1.9.csv": "f1f7022b705e25ca3d31ef88082f88bd9076a7cf1840ff54566860f6620dc597",
    "v1/data/ai-v1.9.json": "5f4b85a1c32d1ab201fe7aa4e9731ffceb324064869d5bd6d28169d8d7ed90d6",
    "v1/data/map-v1.9.json": "79b200943a6dee4b2a2db36415571d11aec17509ef0c500085077b39978c37ea",
    "v1/data/systems-v1.9.json": "a7087f44f0e9accc164ada8b23d80812f5484a44c6f2688e66925e9cbf6b5026",
    "v1/data/ai-v1-original.json": "50ed185fdbe8efd38cacd12ebc60f5aed91c461bc979e7e25135ed469e92e225",
    "v1/data/ai-v1-original.csv": "5161a5362a73a185b230508dbd0e9e921c186684c54a314a79b63db30fa42093",
    "v1/data/ai-v1-revised.json": "921763f3fff4d417eae06e1caa9ba7ce923dc8bdfe5868c7981ede930546a609",
    "v1/data/ai-v1-revised.csv": "82119350fc35cee17492b2218457b2b991e2bdaffdcec6f831ce787a0940bdb3",
    "v1/data/ai-v1.json": "1769ab394b663368bb7b08ed8290d84e951958447e68fa05ca29d1bc0b315e09",
    "v1/data/ai-v1.csv": "3a4174969e907cab901099d8cb6ceefbd107a86bc8c0074a1e2803df51fb8e86",
}


def git(*args):
    return subprocess.check_output(["git", *args])


def digest(data):
    return hashlib.sha256(data).hexdigest()


def expected_files(revision, rehearsal):
    # Replay the allowlisted renderer, including both sets of page transformations.
    command = ["node", "scripts/build.js", "--checksums"]
    if rehearsal:
        return json.loads(subprocess.check_output(command + ["--rehearse"]))
    with TemporaryDirectory() as checkout:
        subprocess.run(["git", "clone", "-q", "--no-checkout", "--no-hardlinks", ".", checkout], check=True)
        subprocess.run(["git", "checkout", "-q", "--detach", revision], cwd=checkout, check=True)
        return json.loads(subprocess.check_output(command, cwd=checkout))


def package():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expected-sha256", help="Require the exact reviewed ZIP digest")
    parser.add_argument("--rehearse", action="store_true", help="Check the isolated offline fixture only")
    args = parser.parse_args()
    if args.rehearse and args.expected_sha256:
        parser.error("Rehearsals cannot be deployment candidates")
    revision = git("rev-parse", "HEAD").decode().strip()
    release = json.loads(Path("release.json").read_bytes() if args.rehearse else git("show", "HEAD:release.json"))
    version = release["version"]
    api = release["communityApi"]
    if api != "https://leaderboard-736259782868.us-central1.run.app/v2":
        raise SystemExit("Unreviewed community service.")
    baseline = json.loads(git("show", "HEAD:docs/review-2026/v1-baseline.json"))
    dist = Path("release-artifacts/rehearsal/site" if args.rehearse else "dist")
    if dist.is_symlink() or not dist.is_dir():
        raise SystemExit("Build a fresh site first.")
    expected = expected_files(revision, args.rehearse)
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
        if digest(data) != expected[name]:
            raise SystemExit(f"Build differs from verified source: {name}")
        if name.endswith(".html"):
            configured = name in ("quiz.html", "leaderboard.html")
            marker = f'<meta name="community-api" content="{api}">'.encode("ascii")
            if data.count(marker) != configured or data.count(b'name="community-api"') != configured:
                raise SystemExit(f"Unexpected community configuration: {name}")
            if name.startswith("v1/") and b'data-edition="archive"' not in data:
                raise SystemExit(f"Missing archive notice: {name}")
        if name.endswith((".html", ".js")) and any(token in data for token in (
                b"__SITE_VERSION__", b"Local preview", b"Second edition preview", b"demo=1",
                b"example-board", b"2.0-preview", b"127.0.0.1", b"../v1/")):
            raise SystemExit(f"Preview content in {name}")
        files[name] = data
    if files.keys() != expected.keys():
        raise SystemExit(f"Missing public files: {sorted(expected.keys() - files.keys())}")
    for name, sha in GENERATED_FILES.items():
        if digest(files[name]) != sha:
            raise SystemExit(f"Unexpected generated data digest: {name}")
        if name.startswith("v1/data/ai-v1") and files[name[3:]] != files[name]:
            raise SystemExit(f"Historical download differs from the archive: {name}")
    for name, sha in baseline["sha256"].items():
        if digest(files["v1/" + name]) != sha:
            raise SystemExit(f"Frozen data changed: {name}")
    if digest(files[FIRST_MATCHES]) != FIRST_MATCHES_SHA256:
        raise SystemExit("Historical first matches differ from the verified archive.")

    out = Path("release-artifacts") / ("rehearsal" if args.rehearse else revision[:12])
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
    report = json.loads(files["data/ai-v2.json"])
    board = json.loads(files["v1/data/final-board.json"])
    manifest = {
        "release": f"v{version} " + ("rehearsal" if args.rehearse else "candidate"),
        "revision": revision,
        "rehearsal": args.rehearse,
        "questionnaire": {"version": "v2", "language": "en", "dimensions": 11},
        "catalogue": {"version": report["commonCatalogue"], "source": "data/v2/systems.json", "systems": 44},
        "scoring": {"version": report["scoring"], "maximum": report["maximum"],
                    "unitsPerStep": report["unitsPerStep"], "cornerstones": "data/v2/cornerstones.json"},
        "statistics": {"series": "community-v2-cornerstones", "api": api,
                       "participation": "default-on, opt-out", "commitment": "opt-in"},
        "map": {"source": "data/v2/map.json", "points": 44, "scoring": "symmetric average"},
        "models": {"report": "data/ai-v2.json", "csv": "data/ai-v2.csv",
                   "versions": [model["version"] for model in report["models"]],
                   "runs": sum(len(s["runs"]) for s in report["series"]),
                   "validQuizzes": sum(s["summary"]["validQuizzes"] for s in report["series"]),
                   "directSelections": sum(s["summary"]["direct"]["valid"] for s in report["series"])},
        "archive": {"version": release["archive"]["version"], "baseline": baseline["revision"],
                    "total": board["total"], "updatedThrough": board["updatedThrough"],
                    "mode": board["mode"], "report": "v1/data/ai-v1.9.json",
                    "snapshot": "v1/data/final-board.json", "readOnly": True},
        "archive_sha256": sha,
        "file_sha256": {name: digest(data) for name, data in files.items()},
    }
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{archive} ({len(files)} files) SHA-256 {sha}")


if __name__ == "__main__":
    package()
