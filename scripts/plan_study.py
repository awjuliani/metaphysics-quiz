"""Generate an offline, reproducible schedule of model requests, shared across models."""
import argparse
from dataclasses import asdict, dataclass
import hashlib
import json
from pathlib import Path
import re

if __package__:
    from . import ai_protocol as protocol, scoring
else:
    import ai_protocol as protocol
    import scoring

ROOT = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class Condition:
    tasks: str = "both"
    order: str = "balanced"
    labels: str = "named"
    framing: str = "historical"
    mode: str = "batch"
    example: str = "rotating"
    sources: bool = True


# Only schedule the affected task in each experimental arm. Controls can be shared.
CONDITIONS = {
    "revised": Condition(labels="blind", framing="reflective", example="none", sources=False),
    "randomized": Condition(),
    "reference": Condition(order="fixed", example="historical"),
    "coded": Condition("quiz", labels="coded"),
    "blind": Condition("quiz", labels="blind"),
    "epistemic": Condition(framing="epistemic"),
    "alternate": Condition("direct", example="alternate"),
    "no-example": Condition("direct", example="none"),
    "names-only": Condition("direct", example="none", sources=False),
    "independent": Condition("quiz", mode="independent"),
    "conversation": Condition("quiz", mode="conversation"),
}
# Each comparison is scoped to one task when the other task also changes.
EXPERIMENTS = {
    "answer-order": ("reference", "randomized", "quiz"),
    "labels": ("coded", "blind", "quiz"),
    "framing": ("randomized", "epistemic", "both"),
    "historical-example": ("reference", "no-example", "direct"),
    "example": ("no-example", "randomized", "direct"),
    "identity": ("randomized", "alternate", "direct"),
    "sources": ("no-example", "names-only", "direct"),
    "batching": ("randomized", "independent", "quiz"),
    "context": ("independent", "conversation", "quiz"),
}


def digest(value):
    encoded = json.dumps(value, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode()).hexdigest()


def catalogue(edition="v1", *, original=False):
    if edition == "v2":
        # Reproduce the original plan hash, including the paths used at collection.
        frozen = ROOT / "studies/v2/original"
        source = frozen if original else ROOT / "data/v2"
        questions = ROOT / "data/v2/dimensions.json"
        inputs = {"data/v2/dimensions.json": hashlib.sha256(questions.read_bytes()).hexdigest(),
                  "data/v2/systems.json": hashlib.sha256((source / "systems.json").read_bytes()).hexdigest()}
        if not original:
            inputs["data/v2/cornerstones.json"] = hashlib.sha256((source / "cornerstones.json").read_bytes()).hexdigest()
        if inputs != scoring.load_json((frozen if original else ROOT / "studies/v2") / "inputs.json"):
            raise ValueError("Second-edition inputs changed since the protocol was frozen")
        dimensions = scoring.load_json(questions)
        systems = scoring.load_json(source / "systems.json")
        ids = scoring.evaluate("system-ids", dimensions, systems, edition=edition)
        if len(ids) != 44 or len(systems) != 44:
            raise ValueError("Expected the 44 distinct second-edition system names")
        return dimensions, systems, ids, inputs
    if edition != "v1":
        raise ValueError("Unknown study edition")
    baseline = scoring.load_json(ROOT / "docs/review-2026/v1-baseline.json")
    inputs = {}
    for path in ("data/dimensions.json", "data/systems.json"):
        inputs[path] = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()
        if inputs[path] != baseline["sha256"][path]:
            raise ValueError(f"{path} differs from the v1 baseline")
    dimensions = scoring.load_json(ROOT / "data/dimensions.json")
    systems = scoring.load_json(ROOT / "data/systems.json")
    ids = scoring.evaluate("system-ids", dimensions, systems)
    return dimensions, systems, ids, inputs


def validate(config):
    fields = {"study", "seed", "models", "experiments"}
    if not isinstance(config, dict) or set(config) - {"replicates", "base", "edition"} != fields:
        raise ValueError("Expected study, seed, models, experiments and optional edition, replicates and base")
    study = config["study"]
    if not valid_id(study) or study in ("archive-34", "archive-40"):
        raise ValueError("Invalid or reserved study ID")
    if not isinstance(config["seed"], str) or not config["seed"].strip():
        raise ValueError("Set an explicit non-empty order seed")
    count = config.get("replicates", 20)
    if type(count) is not int or not 1 <= count <= 1000:
        raise ValueError("Expected 1 to 1000 replicates")
    models = config["models"]
    if not isinstance(models, list) or not models:
        raise ValueError("Provide a non-empty models list")
    versions = set()
    targets = set()
    for model in models:
        if not isinstance(model, dict) or set(model) != {"version", "model", "revision"}:
            raise ValueError("Each model needs version, model and revision")
        version, target, revision = model["version"], model["model"], model["revision"]
        if not valid_id(version) or version in versions:
            raise ValueError("Invalid or duplicate version")
        if not isinstance(target, str) or not re.fullmatch(r"[a-zA-Z0-9.-]+/[a-zA-Z0-9.-]+", target):
            raise ValueError("Expected a provider/model ID")
        if revision is not None and (not isinstance(revision, str) or not revision.strip()):
            raise ValueError("Revision must be a nonempty string or null")
        if (target, revision) in targets:
            raise ValueError("Duplicate model and revision")
        versions.add(version)
        targets.add((target, revision))
    experiments = config["experiments"]
    if (not isinstance(experiments, list) or
            any(not isinstance(e, str) or e not in EXPERIMENTS for e in experiments) or
            len(experiments) != len(set(experiments))):
        raise ValueError("Expected distinct experiments from " + ", ".join(EXPERIMENTS))
    base = config.get("base", "revised")
    if base not in ("reference", "randomized", "revised"):
        raise ValueError("Expected reference, randomized or revised base")
    if config.get("edition") == "v2" and (base != "revised" or experiments):
        raise ValueError("V2 uses the revised protocol without v1 experimental arms")
    arms = {base}
    for name in experiments:
        arms.update(EXPERIMENTS[name][:2])
    if count % 4 and any(CONDITIONS[a].tasks != "direct" and CONDITIONS[a].order == "balanced" for a in arms):
        raise ValueError("Counterbalancing requires a multiple of four replicates")
    return count, [a for a in CONDITIONS if a in arms]


def valid_id(value):
    return isinstance(value, str) and re.fullmatch(r"[a-z0-9][a-z0-9.-]*", value)


def shuffled(values, *key):
    # Hash a stable index in a separate namespace for each series of draws.
    return [values[i] for i in sorted(range(len(values)), key=lambda i: digest([*key, i]))]


def balance(dim, seed, replicate):
    # Randomly relabel a balanced Latin square and shuffle its rows for each block.
    # Each answer occupies each slot once and precedes every other answer once.
    block, row = divmod(replicate - 1, 4)
    key = (seed, "options", dim["id"], block)
    options = shuffled(dim["options"], *key)
    offset = shuffled(range(4), *key, "rows")[row]
    return dict(dim, options=[options[(offset + i) % 4] for i in (0, 1, 3, 2)])


def examples(systems, seed, replicate):
    # Pair opposite halves of an independent shuffled deck. Over 20 matched
    # pairs each system appears once. Over 40, each appears once in each arm.
    block, index = divmod(replicate - 1, len(systems))
    deck = shuffled(systems, seed, "examples", block)
    return {"historical": "Platonism", "none": None, "rotating": deck[index]["name"],
            "alternate": deck[(index + len(deck) // 2) % len(deck)]["name"]}


def make_run(name, replicate, dimensions, systems, ids, seed, exemplars):
    arm = CONDITIONS[name]
    requests = []
    order = {}
    if arm.tasks in ("both", "direct"):
        order["direct"] = [ids[s["name"]] for s in systems]
        system = exemplars[arm.example]
        example = protocol.EXAMPLE if arm.example == "historical" else None
        if system and example is None:
            example = protocol.example_for(system)
        messages = protocol.direct_messages(systems, framing=arm.framing, example=example, sources=arm.sources)
        requests.append(dict(task="direct", messages=messages, exampleSystem=ids.get(system)))
    if arm.tasks in ("both", "quiz"):
        if arm.order == "balanced":
            dimensions = [balance(d, seed, replicate) for d in dimensions]
        order["dimensions"] = [d["id"] for d in dimensions]
        order["options"] = {d["id"]: [o["value"] for o in d["options"]] for d in dimensions}
        batch = arm.mode == "batch"
        for group in ([dimensions] if batch else [[d] for d in dimensions]):
            messages = protocol.quiz_messages(group, batch=batch, framing=arm.framing, labels=arm.labels)
            requests.append(dict(task="quiz", messages=messages, answerKey=protocol.answer_key(group, arm.labels)))
    for i, request in enumerate(requests, 1):
        request["step"] = i
        request["templateHash"] = digest(request["messages"])
    return dict(condition=name, replicate=replicate, order=order, requests=requests)


def render_step(run, step, earlier=()):
    """Return only the wire messages. In conversation mode validate and replay prior turns."""
    requests = run["requests"]
    context = CONDITIONS[run["condition"]].mode == "conversation"
    if type(step) is not int or not 1 <= step <= len(requests) or len(earlier) != (step - 1 if context else 0):
        raise ValueError("Unexpected step or history")
    messages = list(requests[step - 1]["messages"])
    if context:
        turns = []
        for request, response in zip(requests, earlier):
            protocol.decode_answers(response, request["answerKey"])
            turns.extend([request["messages"][1], {"role": "assistant", "content": response}])
        messages[1:1] = turns
    return messages


def plan(config):
    count, arms = validate(config)
    edition = config.get("edition", "v1")
    original = edition == "v2" and config["study"] in scoring.load_json(ROOT / "studies/v2/original/studies.json")
    dimensions, systems, ids, inputs = catalogue(edition, original=original)
    if edition == "v2" and not original:
        # Keep the same randomized slot for each of the 43 returning names.
        by_id = {s["id"]: s for s in systems}
        systems = [by_id["nahua-process-metaphysics" if s["id"] == "zero-ontology" else s["id"]]
                   for s in scoring.load_json(ROOT / "studies/v2/original/systems.json")]
    seed = config["seed"]
    runs = []
    totals = dict.fromkeys(arms, 0)
    for r in range(1, count + 1):
        dims = shuffled(dimensions, seed, "dimensions", r)
        menu = shuffled(systems, seed, "direct", r)
        exemplars = examples(systems, seed, r)
        for name in shuffled(arms, seed, "arm", r):
            run = make_run(name, r, dims, menu, ids, seed, exemplars)
            runs.append(run)
            totals[name] += len(run["requests"])
    body = {
        "schema": 1, "study": config["study"], "seed": seed, "replicates": count,
        "base": config.get("base", "revised"), "models": config["models"], "inputs": inputs, "systemIds": ids,
        "questionnaire": "v1", "catalogue": "v1-40", "scoring": "v1",
        "settings": {"transport": "openrouter", "response_format": {"type": "json_object"},
                     "sampling": "provider-default", "routing": "provider-default"},
        "conditions": {a: dict(protocol=a + "-1", **asdict(CONDITIONS[a])) for a in arms},
        "experiments": {e: dict(control=c, treatment=t, tasks=tasks)
                        for e, (c, t, tasks) in EXPERIMENTS.items() if e in config["experiments"]},
        "requestsPerModel": totals, "totalRequests": sum(totals.values()) * len(config["models"]),
        "schedule": runs,
    }
    if edition == "v2":
        body.update(questionnaire="v2", catalogue="v2-44" if original else "v2-44-nahua", scoring="v2-hamming" if original else "v2-cornerstones")
        body["conditions"]["revised"]["protocol"] = "revised-2"
    return dict(body, planHash=digest(body))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study", type=Path, nargs="?", default=ROOT / "studies/revised.json")
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true", help="Print the full plan including all prompts")
    output.add_argument("--save", action="store_true", help="Save a private plan under release-artifacts/ai-plans")
    args = parser.parse_args()
    try:
        result = plan(scoring.load_json(args.study))
        if args.json:
            print(json.dumps(result, ensure_ascii=False))
            return
        print(f"Offline study {result['study']} · {result['replicates']} replicates per model")
        print(result["questionnaire"], "·", result["catalogue"], "·", result["scoring"])
        for name, comparison in result["experiments"].items():
            print(f"  {name} ({comparison['tasks']}) · {comparison['control']} vs {comparison['treatment']}")
        for arm, requests in result["requestsPerModel"].items():
            print(f"  {arm:<18} {requests:>5} requests per model")
        print(f"{len(result['models'])} model(s) · {result['totalRequests']} planned requests before retries · 0 sent")
        print("Plan SHA-256", result["planHash"])
        if args.save:
            folder = ROOT / "release-artifacts/ai-plans"
            folder.mkdir(parents=True, exist_ok=True)
            path = folder / (result["planHash"] + ".json")
            with path.open("x", encoding="utf-8") as stream:
                json.dump(result, stream, ensure_ascii=False, indent=2)
            print(path)
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
