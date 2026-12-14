"""Offline model, map and archive tests. No inference SDK or credentials required."""
import csv
from contextlib import redirect_stdout
from io import StringIO
from tempfile import TemporaryDirectory
import json
from math import sqrt
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / "docs/review-2026"
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(REVIEW))

import audit
import quiz_llm
import run_batch_quiz
import scoring

DIMS = scoring.load_json(ROOT / "data/dimensions.json")
SYSTEMS = scoring.load_json(ROOT / "data/systems.json")
PROFILE = SYSTEMS[0]["profile"]


class ModelTests(unittest.TestCase):
    def test_bad_answers_fail_instead_of_scoring(self):
        for bad in [None, {}, [], {"ontology": "bad"}, dict(PROFILE, more=True),
                    dict(PROFILE, ontology=["Dualism"]), dict(PROFILE, ontology="Dualism: text")]:
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    quiz_llm.parse_answers(json.dumps(bad), DIMS)
                with self.assertRaises(ValueError):
                    quiz_llm.calculate_score(bad, SYSTEMS, DIMS)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            quiz_llm.parse_answers('{"ontology":"Idealism","ontology":"Dualism"}', DIMS[:1])

    @patch("quiz_llm.get_llm_response")
    @patch("quiz_llm.random.shuffle", lambda values: None)
    def test_sequential_requires_one_answer_for_each_requested_key(self, request):
        valid = [json.dumps({d["id"]: PROFILE[d["id"]]}) for d in DIMS]
        request.side_effect = valid
        result = quiz_llm.run_quiz("test", "", DIMS, SYSTEMS, verbose=False, sequential=True)
        self.assertEqual(result[0]["percentage"], 100)
        for last in ["{}", valid[0], json.dumps(PROFILE), "[]", "malformed"]:
            request.side_effect = valid[:-1] + [last]
            with self.assertRaises(ValueError):
                quiz_llm.run_quiz("test", "", DIMS, SYSTEMS, verbose=False, sequential=True)

    @patch("quiz_llm.get_llm_response")
    def test_direct_failure_is_independent_of_quiz(self, request):
        request.side_effect = [json.dumps({"system_choice": "Unknown", "explanation": "test"}),
                               json.dumps(PROFILE)]
        self.assertEqual(quiz_llm.ask_self_id("test", "", SYSTEMS, verbose=False), (None, None))
        scores = quiz_llm.run_quiz("test", "", DIMS, SYSTEMS, verbose=False)
        self.assertEqual(scores[0]["name"], SYSTEMS[0]["name"])
        self.assertTrue(any(score["percentage"] == 62.5 for score in scores))

    @patch("quiz_llm.load_key", return_value="mock")
    @patch("quiz_llm.get_llm_response")
    def test_batch_keeps_direct_picks_separate_when_all_quizzes_fail(self, request, _key):
        request.side_effect = [json.dumps({"system_choice": "Deism", "explanation": "test"}), "{}"]
        with TemporaryDirectory() as tmp:
            output = Path(tmp) / "result.json"
            args = ["run_batch_quiz.py", "--model", "test", "--n", "1", "--output", str(output)]
            with patch.object(sys, "argv", args), redirect_stdout(StringIO()):
                run_batch_quiz.main()
            result, = scoring.load_json(output)
        self.assertEqual(result["stated_commitment_distribution"], {"Deism": 1})
        self.assertEqual(result["valid_direct_picks"], 1)
        self.assertEqual(result["failed_quizzes"], 1)
        self.assertEqual(result["runs"], 0)
        self.assertIsNone(result["top_match"])
        self.assertEqual(result["match_scores"], {})

    def test_unusable_catalogue_fails_before_request(self):
        with patch("quiz_llm.get_llm_response") as request:
            with self.assertRaises(ValueError):
                quiz_llm.run_quiz("test", "", DIMS[:-1], SYSTEMS, verbose=False)
            request.assert_not_called()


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
