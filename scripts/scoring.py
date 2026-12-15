"""Offline interface to the same scorer used by the site."""
import json
from pathlib import Path
import subprocess


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def load_json(filename):
    with open(filename, encoding="utf-8") as stream:
        return json.load(stream, object_pairs_hook=unique_keys)


def evaluate(action, dimensions, systems, responses=None, *, edition="v1"):
    request = dict(action=action, dimensions=dimensions, systems=systems, responses=responses, edition=edition)
    result = subprocess.run(
        ["node", str(Path(__file__).with_name("score.js"))],
        input=json.dumps(request, allow_nan=False), text=True, capture_output=True, check=False,
    )
    if result.returncode:
        raise ValueError(result.stderr.strip() or "Scoring failed")
    return json.loads(result.stdout)
