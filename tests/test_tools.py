"""Offline model, map and archive tests. No inference SDK or credentials required."""
import csv
from io import StringIO
import json
from math import sqrt
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / "docs/review-2026"
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(REVIEW))

import audit
import scoring

DIMS = scoring.load_json(ROOT / "data/dimensions.json")
SYSTEMS = scoring.load_json(ROOT / "data/systems.json")
PROFILE = SYSTEMS[0]["profile"]


class ScoringTests(unittest.TestCase):
    def test_t5_requires_explicit_edition_and_preserves_thomism_identity(self):
        dims = scoring.load_json(ROOT / "data/v2/dimensions.json")
        systems = scoring.load_json(ROOT / "data/v2/systems.json")
        answers = [next(s["profile"] for s in systems if s["name"] == "Thomism")]
        result, = scoring.evaluate("score", dims, systems, answers, edition="v2")
        self.assertEqual(result[0], {"name": "Thomism", "distance": 0, "percentage": 100})
        self.assertEqual(result[1]["distance"], 1)
        weighted, = scoring.evaluate("score-cornerstones", dims, systems, answers, edition="v2")
        self.assertEqual(weighted[0], {"name": "Thomism", "distance": 0, "percentage": 100,
                                      "maximum": 72, "unitsPerStep": 3})
        self.assertEqual({row["name"] for row in weighted if row["distance"] == 3},
                         {"Evolutionary Theism", "Hermeticism"})
        with self.assertRaises(ValueError):
            scoring.evaluate("score-cornerstones", DIMS, SYSTEMS, [PROFILE])
        self.assertEqual(scoring.evaluate("system-ids", dims, systems, edition="v2")["Thomism"], "classical-theism")
        with self.assertRaises(ValueError):
            scoring.evaluate("score", dims, systems, answers)
        with self.assertRaises(ValueError):
            scoring.evaluate("score", DIMS, SYSTEMS, [PROFILE], edition="v2")

    def test_invalid_profiles_never_receive_a_score(self):
        for bad in [None, {}, [], {"ontology": "bad"}, dict(PROFILE, more=True),
                    dict(PROFILE, ontology=["Dualism"]), dict(PROFILE, ontology="Dualism: text")]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                scoring.evaluate("score", DIMS, SYSTEMS, [bad])


class ReplayTests(unittest.TestCase):
    def test_historical_csv_is_byte_identical(self):
        replay = subprocess.check_output([sys.executable, str(REVIEW / "audit.py"), "--csv"], cwd=ROOT)
        self.assertEqual(replay, (REVIEW / "inferred-model-runs.csv").read_bytes())

    def test_public_csv_matches_the_independent_archive_replay(self):
        # Read the generated file through a CSV parser, independently of the JS exporter.
        source = """
            const {archiveReport, archiveFiles} = require('./scripts/ai-archive');
            const {id} = require('./js/catalogue');
            const report = archiveReport();
            const systems = require('./data/systems.json').map(s => [id(s.name), s.name]);
            const csv = archiveFiles(report)['data/ai-v1.csv'];
            console.log(JSON.stringify({models: report.models, systems: Object.fromEntries(systems), csv}));
        """
        export = json.loads(subprocess.check_output(["node", "-e", source], cwd=ROOT))
        names = export["systems"]
        models = {item["version"]: item["model"] for item in export["models"]}
        with (REVIEW / "inferred-model-runs.csv").open(newline="") as stream:
            expected = {(row["model"], row["run"]): row for row in csv.DictReader(stream)}
        for row in csv.DictReader(StringIO(export["csv"])):
            original = expected.pop((models[row["version"]], row["replicate"]))
            self.assertEqual(row["origin"], "reconstructed")
            self.assertEqual(row["catalogue"], "v1-34" if audit.EARLY.startswith(original["reference_commit"]) else "v1-40")
            self.assertEqual(row["direct_status"], "valid" if original["direct_choice"] else "missing")
            self.assertEqual(names.get(row["direct_system"], ""), original["direct_choice"])
            for dim in DIMS:
                self.assertEqual(row[dim["id"]], original["inferred_" + dim["id"]])
            for column, reference in [("original_leaders", "original_joint_leaders"), ("common_leaders", "leaders_40")]:
                self.assertEqual(sorted(names[key] for key in row[column].split("|")), original[reference].split(" | "))
            self.assertEqual(row["common_distance"], original["distance_40"])
        self.assertFalse(expected)

    def test_archived_profiles_and_scores(self):
        rows = list(csv.DictReader(StringIO((REVIEW / "inferred-model-runs.csv").read_text())))
        self.assertEqual(len({(r["model"], r["run"]) for r in rows}), 160)
        checked = 0
        for revision in [audit.EARLY, audit.LATE]:
            models = {r["model"]: r for r in audit.read(revision, "batch_results")}
            cohort = [r for r in rows if revision.startswith(r["reference_commit"])]
            answers = [{d["id"]: r["inferred_" + d["id"]] for d in DIMS} for r in cohort]
            scores = scoring.evaluate("score", audit.read(revision, "dimensions"),
                                      audit.read(revision, "systems"), answers)
            for row, ranked in zip(cohort, scores):
                model = models[row["model"]]
                index = int(row["run"]) - 1
                self.assertEqual(ranked[0]["name"], model["run_details"][index]["top_match"])
                for score in ranked:
                    # Only the historical archive used Python's ties-to-even rounding.
                    self.assertEqual(round(score["percentage"]), model["per_system_runs"][score["name"]][index])
                    checked += 1
            current = scoring.evaluate("score", DIMS, SYSTEMS, answers)
            for row, ranked in zip(cohort, current):
                leaders = sorted(x["name"] for x in ranked if x["distance"] == ranked[0]["distance"])
                self.assertEqual(leaders, row["leaders_40"].split(" | "))
                self.assertEqual(ranked[0]["distance"], int(row["distance_40"]))
        self.assertEqual(checked, 5560)

    def test_map_encodings_match_v1_euclidean_geometry(self):
        codes = audit.catalogue(audit.LATE)
        tetra = scoring.evaluate("tetralemma", DIMS, SYSTEMS)
        onehot = scoring.evaluate("onehot", DIMS, SYSTEMS)
        for i, a in enumerate(SYSTEMS):
            for j, b in enumerate(SYSTEMS):
                distance = audit.POPCOUNT[codes[a["name"]] ^ codes[b["name"]]]
                unequal = sum(a["profile"][k] != b["profile"][k] for k in PROFILE)
                self.assertAlmostEqual(tetra[i][j], sqrt(distance))
                self.assertAlmostEqual(onehot[i][j], sqrt(2 * unequal))
        for encoding in ["tetralemma", "onehot"]:
            with self.assertRaises(ValueError):
                scoring.evaluate(encoding, DIMS, SYSTEMS + [{"name": "invalid", "profile": {}}])
