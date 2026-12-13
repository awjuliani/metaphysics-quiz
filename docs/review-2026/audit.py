"""Reproduce the December 2026 review offline with Python 3.9+ and the Git history.

Run python3 docs/review-2026/audit.py [--runs | --csv] from the repo root.
The flags print inferred choices as JSON or CSV instead of the audit summary.
"""
import argparse
from collections import Counter, defaultdict
import csv
from itertools import product
import json
from math import dist
from pathlib import Path
from statistics import mean
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
EARLY = "c9988c59068a97eb02d7b71f2f5c8d7746137283"
LATE = "f2dba4809e819b953c266b18ee45e706fb053058"
BITS = (1, 2, 3, 0)  # A, B, both, neither
POPCOUNT = [bin(i).count("1") for i in range(65536)]


def read(revision, file):
    return json.loads(subprocess.check_output(
        ["git", "show", f"{revision}:data/{file}.json"], cwd=ROOT))


def choices(revision):
    dims = read(revision, "dimensions")
    opts = {d["id"]: [o["value"] for o in d["options"]] for d in dims}
    assert len(opts) == len(dims) == 8 and all(len(set(v)) == len(v) == 4 for v in opts.values())
    return opts


def encode(row):
    return sum(BITS[value] << (2 * i) for i, value in enumerate(row))


def catalogue(revision):
    opts = choices(revision)
    systems = read(revision, "systems")
    codes = {}
    for system in systems:
        profile = system["profile"]
        assert profile.keys() == opts.keys()
        codes[system["name"]] = encode([values.index(profile[k]) for k, values in opts.items()])
    assert len(systems) == len(codes) == len(set(codes.values()))
    return dict(sorted(codes.items()))


def landscape(codes):
    names = list(codes)
    ties, best, first, shared, unique = (Counter() for _ in range(5))
    disjoint = 0
    # Count unequal dimensions without distinguishing adjacent from opposite.
    unequal = [POPCOUNT[(v | (v >> 1)) & 0x5555] for v in range(65536)]
    for person in range(65536):
        differences = [person ^ code for code in codes.values()]
        distances = [POPCOUNT[x] for x in differences]
        closest = min(distances)
        winners = [names[i] for i, d in enumerate(distances) if d == closest]
        categorical = [unequal[x] for x in differences]
        alternative = min(categorical)
        disjoint += not any(d == closest and c == alternative for d, c in zip(distances, categorical))
        ties[len(winners)] += 1
        best[closest] += 1
        first[winners[0]] += 1
        if len(winners) == 1:
            unique[winners[0]] += 1
        for name in winners:
            shared[name] += 1 / len(winners)
    print("First place multiplicities", dict(sorted(ties.items())))
    print("Minimum distances", dict(sorted(best.items())))
    print("Best similarity at least 75%", sum(n for d, n in best.items() if d <= 4))
    print("Tied", 65536 - ties[1], "Disjoint winner sets vs categorical", disjoint)
    print("Mean best similarity", 100 * (1 - sum(k * n for k, n in best.items()) / 65536 / 16))
    print("System | unique | alphabetical | split")
    for name in names:
        print(name, unique[name], first[name], round(shared[name], 2), sep=" | ")


def map_check(codes):
    points = read(LATE, "systems_map")
    originals = {s["name"]: s for s in read(LATE, "systems")}
    assert len(points) == len(codes) and {p["name"] for p in points} == codes.keys()
    for point in points:
        assert all(point[k] == originals[point["name"]][k] for k in ("description", "profile"))
    coords = {p["name"]: (p["x"], p["y"]) for p in points}
    misses = []
    for name, code in codes.items():
        others = {n: POPCOUNT[v ^ code] for n, v in codes.items() if n != name}
        near = min(others, key=lambda n: dist(coords[name], coords[n]))
        if others[near] > min(others.values()):
            misses.append((name, near, others[near], min(others.values())))
    print("Projected nearest outside exact nearest set", len(misses), misses)


def recover(revision, models):
    """Match all scores, allowing even a missing/invalid option at any position.

    Split the eight dimensions in half. For each right half look up every
    compatible left half by subtracting its distances from the observed vector.
    """
    opts = choices(revision)
    codes = catalogue(revision)
    # Historical Python round() makes a one-to-one code for each distance.
    inverse = {round(100 * (1 - d / 16)): d for d in range(17)}
    assert len(inverse) == 17

    def halves(start):
        for row in product(range(5), repeat=4):
            # 4 means that the historical scorer skipped this dimension.
            valid = sum(3 << (2 * i) for i, x in enumerate(row) if x != 4)
            value = encode([x if x != 4 else 3 for x in row])
            yield row, tuple(POPCOUNT[((c >> start) ^ value) & valid] for c in codes.values())

    left = defaultdict(list)
    for row, vector in halves(0):
        left[vector].append(row)
    right = list(halves(8))
    for model in models:
        scores = model["per_system_runs"]
        assert scores.keys() == codes.keys() == model["match_scores"].keys()
        assert len(model["run_details"]) == model["runs"]
        for n, series in scores.items():
            assert len(series) == model["runs"] and sum(series) == model["match_scores"][n]
        for i, detail in enumerate(model["run_details"]):
            target = tuple(inverse[scores[n][i]] for n in codes)
            candidates = []
            for suffix, vector in right:
                need = tuple(a - b for a, b in zip(target, vector))
                candidates.extend(prefix + suffix for prefix in left.get(need, []))
            assert len(candidates) == 1, (model["model"], i, candidates)
            row = candidates[0]
            assert 4 not in row, (model["model"], i, "partial")
            assert tuple(POPCOUNT[c ^ encode(row)] for c in codes.values()) == target
            tied = [n for n, d in zip(codes, target) if d == min(target)]
            assert tied[0] == detail["top_match"] and inverse[detail["percentage"]] == min(target)
            yield dict(model=model["model"], run=detail["run"], reference_commit=revision,
                       inferred_answers={k: v[x] for (k, v), x in zip(opts.items(), row)},
                       original_joint_leaders=tied, stated=detail["stated_commitment"])


def rescore(runs, opts, codes):
    for r in runs:
        x = encode([opts[k].index(r["inferred_answers"][k]) for k in opts])
        distances = {n: POPCOUNT[x ^ c] for n, c in codes.items()}
        best = min(distances.values())
        r["leaders_40"] = [n for n, d in distances.items() if d == best]
        r["distance_40"] = best


def write_csv(runs, opts):
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["model", "run", "reference_commit", "direct_choice",
                     *["inferred_" + k for k in opts], "original_joint_leaders",
                     "leaders_40", "distance_40"])
    for r in runs:
        writer.writerow([r["model"], r["run"], r["reference_commit"][:7], r["stated"],
                         *[r["inferred_answers"][k] for k in opts],
                         " | ".join(r["original_joint_leaders"]), " | ".join(r["leaders_40"]),
                         r["distance_40"]])


def model_check(models, runs, opts, codes):
    totals = Counter()
    print("Inferred answer counts", Counter(value for r in runs for value in r["inferred_answers"].values()))
    print("Distinct profiles", len({tuple(r["inferred_answers"].values()) for r in runs}))
    for model in models:
        subset = [r for r in runs if r["model"] == model["model"]]
        responses = [encode([opts[k].index(r["inferred_answers"][k]) for k in opts]) for r in subset]
        means = {n: mean(100 * (1 - POPCOUNT[x ^ c] / 16) for x in responses) for n, c in codes.items()}
        rescore = [n for n, m in means.items() if m == max(means.values())]
        stats = Counter()
        original_leads = Counter(n for r in subset for n in r["original_joint_leaders"])
        for r in subset:
            leaders = r["leaders_40"]
            stats["ties"] += len(r["original_joint_leaders"]) > 1
            stats["changed_set"] += leaders != r["original_joint_leaders"]
            stats["changed_first"] += leaders[0] != r["original_joint_leaders"][0]
            stats["valid_stated"] += r["stated"] in model["match_scores"]
            stats["stated_among_leaders"] += r["stated"] in r["original_joint_leaders"]
        totals.update(stats)
        rendered = sorted(model["match_scores"], key=lambda n: -int(model["match_scores"][n] / len(subset) + 0.5))
        print(model["model"], len(subset), len(set(responses)), dict(stats),
              "stored / UI / rescored", model["top_match"], rendered[0], rescore, max(means.values()))
        print("Original leads including ties", dict(original_leads))
    print("Totals", dict(totals))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--runs", action="store_true")
    output.add_argument("--csv", action="store_true")
    args = parser.parse_args()
    old, all_models = (read(r, "batch_results") for r in (EARLY, LATE))
    assert old == all_models[:len(old)] and choices(EARLY) == choices(LATE)
    rows = list(recover(EARLY, old)) + list(recover(LATE, all_models[len(old):]))
    current = catalogue(LATE)
    rescore(rows, choices(LATE), current)
    if args.runs:
        print(json.dumps(rows, indent=2, ensure_ascii=False))
    elif args.csv:
        write_csv(rows, choices(LATE))
    else:
        model_check(all_models, rows, choices(LATE), current)
        map_check(current)
        landscape(current)
