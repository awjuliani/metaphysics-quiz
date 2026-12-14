"""Rebuild the one reviewed recovery target from a pinned local Git revision."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile


def verify(directory, previous):
    manifest = json.loads((directory / "manifest.json").read_bytes())
    archive = directory / "site.zip"
    if (manifest["revision"] != previous["revision"] or
            manifest["archive_sha256"] != previous["sha256"] or
            hashlib.sha256(archive.read_bytes()).hexdigest() != previous["sha256"]):
        raise ValueError("Recovery package or revision does not match release.json")
    with ZipFile(archive) as site:
        files = {name: hashlib.sha256(site.read(name)).hexdigest() for name in site.namelist()}
        if files != manifest["file_sha256"]:
            raise ValueError("Recovery manifest differs from the verified ZIP")


def main():
    previous = json.loads(Path("release.json").read_bytes())["previous"]
    revision = previous["revision"]
    tag = f'refs/tags/v{previous["version"]}^{{commit}}'
    if subprocess.check_output(["git", "rev-parse", "--verify", tag]).decode().strip() != revision:
        raise SystemExit("Recovery tag moved")
    subprocess.run(["git", "merge-base", "--is-ancestor", revision, "HEAD"], check=True)
    output = Path("release-artifacts/previous")
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output) as temp:
        root = Path(temp)
        # Use the tagged build tools in isolation. Never switch the operator's checkout.
        subprocess.run(["git", "clone", "-q", "--no-checkout", "--no-hardlinks", ".", temp], check=True)
        subprocess.run(["git", "checkout", "-q", "--detach", revision], cwd=root, check=True)
        subprocess.run(["node", "scripts/build.js"], cwd=root, check=True)
        subprocess.run([sys.executable, "scripts/package-release.py", "--expected-sha256",
                        previous["sha256"]], cwd=root, check=True)
        source = root / "release-artifacts" / revision[:12]
        verify(source, previous)
        for name in ["site.zip", "manifest.json"]:
            shutil.copyfile(source / name, output / name)
    verify(output, previous)
    # A fresh directory prevents stale files from a different version being deployed.
    site_path = output / "site"
    if site_path.exists():
        shutil.rmtree(site_path)
    with ZipFile(output / "site.zip") as site:
        site.extractall(site_path)


if __name__ == "__main__":
    main()
