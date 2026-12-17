"""Offline acceptance checks for the versioned AI evaluation protocol."""
import csv
import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import ai_protocol as protocol
import plan_study as planner
from scoring import load_json


def config(name):
    return load_json(ROOT / f"studies/{name}.json")


def response(request, answers):
    """Simulate wire tokens for the same underlying judgment in any presentation."""
    return json.dumps({d: next(token for token, value in mapping.items() if value == answers[d])
                       for d, mapping in request["answerKey"].items()})


class StudyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.full = planner.plan(config("methods"))
        cls.runs = {(r["condition"], r["replicate"]): r for r in cls.full["schedule"]}
        cls.dims, cls.systems, cls.ids, _ = planner.catalogue()

    def test_second_edition_uses_the_human_quiz_and_balanced_orders(self):
        spec = config("v2/preview")
        plan = planner.plan(spec)
        self.assertEqual(plan["conditions"]["revised"]["protocol"], "revised-2")
        self.assertEqual(plan["totalRequests"], 40)
        self.assertEqual(plan["planHash"], "68dad27a91a4c3b5255bd0ca37da87c00c382c766e0b14ca2c50dfb5630c251b")
        old = planner.plan(config("v2/pilot"))
        self.assertEqual(old["planHash"], "4bbf8662dfe97f58a89a08e0955729115dc5ff534d0527fb6d6abb2f101e1900")
        self.assertEqual(plan["catalogue"], "v2-44-nahua")
        self.assertEqual(plan["scoring"], "v2-cornerstones")
        self.assertIn("data/v2/cornerstones.json", plan["inputs"])
        for original, current in zip(old["schedule"], plan["schedule"]):
            self.assertEqual(original["requests"][1], current["requests"][1])
            self.assertEqual(current["order"]["direct"], [
                "nahua-process-metaphysics" if key == "zero-ontology" else key
                for key in original["order"]["direct"]])
        dims, systems, ids, _ = planner.catalogue("v2")
        public_dims = load_json(ROOT / "data/v2/dimensions.json")
        public_systems = load_json(ROOT / "data/v2/systems.json")
        self.assertEqual((len(dims), len(systems), ids["Thomism"]), (11, 44, "classical-theism"))
        for run in plan["schedule"]:
            direct, quiz = run["requests"]
            self.assertIsNone(direct["exampleSystem"])
            names = [line[2:] for line in direct["messages"][0]["content"].splitlines() if line.startswith("- ")]
            self.assertCountEqual(names, list(ids))
            self.assertEqual([ids[n] for n in names], run["order"]["direct"])
            prompt = quiz["messages"][1]["content"]
            self.assertEqual(len(quiz["answerKey"]), 11)
            self.assertTrue(all(s["summary"] not in direct["messages"][0]["content"] for s in public_systems))
            for dim in public_dims:
                self.assertIn(dim["question"], prompt)
                self.assertNotIn(dim["help"], prompt)
                for option in dim["options"]:
                    self.assertIn(option["label"], prompt)
                    self.assertNotIn(option["example"], prompt)
            answers = systems[0]["profile"]
            self.assertEqual(protocol.decode_answers(response(quiz, answers), quiz["answerKey"]), answers)
        for dim in dims:
            for start in range(0, 20, 4):
                block = [r["order"]["options"][dim["id"]] for r in plan["schedule"][start:start+4]]
                for column in zip(*block):
                    self.assertEqual(len(set(column)), 4)
        for overrides in (dict(base="reference"), dict(experiments=["labels"]), dict(edition="v3")):
            with self.assertRaises(ValueError):
                planner.plan(dict(spec, **overrides))
        self.assertEqual(planner.plan(config("gpt-5.5-revised"))["planHash"],
                         "d756083e9614060ed9a2354651f99cac7cf4b156567d78aaa6f0927a1cce95de")

    def test_revised_matches_human_text_and_pairs_with_reference(self):
        spec = config("gpt-5.1-revised")
        revised = planner.plan(spec)
        del spec["base"]
        self.assertEqual(revised, planner.plan(spec))
        reference = planner.plan(config("gpt-5.1-reference"))
        self.assertEqual(revised["totalRequests"], 40)
        self.assertEqual(reference["models"], revised["models"])
        for new, old in zip(revised["schedule"], reference["schedule"]):
            for key in ("dimensions", "direct"):
                self.assertEqual(new["order"][key], old["order"][key])
            direct, quiz = new["requests"]
            self.assertIsNone(direct["exampleSystem"])
            menu = direct["messages"][0]["content"]
            self.assertIn("most likely to be true", menu)
            self.assertNotIn("Example:", menu)
            self.assertNotIn("Primary Text:", menu)
            self.assertEqual([self.ids[s[2:]] for s in menu.splitlines() if s.startswith("- ")],
                             new["order"]["direct"])
            instruction, prompt = quiz["messages"]
            self.assertIn("most likely to be true", instruction["content"])
            blocks = prompt["content"].split("\n\n")
            dims = {d["id"]: d for d in self.dims}
            self.assertEqual(len(blocks), 9)
            for key, block in zip(new["order"]["dimensions"], blocks):
                dim = dims[key]
                by_value = {o["value"]: o["label"] for o in dim["options"]}
                tokens = quiz["answerKey"][key]
                self.assertEqual(list(tokens), list("ABCD"))
                self.assertEqual(list(tokens.values()), new["order"]["options"][key])
                self.assertEqual(block.splitlines(), [key + ": " + dim["question"]] +
                                 [letter + ". " + by_value[value] for letter, value in tokens.items()])
            self.assertEqual(new["order"]["options"], self.runs["randomized", new["replicate"]]["order"]["options"])

    def test_reference_messages_match_unshuffled_historical_templates(self):
        # Recorded from the pre-refactor quiz_llm.py with random.shuffle disabled.
        self.assertEqual(planner.digest(protocol.quiz_messages(self.dims)),
                         "0c4459dc2b2389d919a7d64122ad86b56bd4a75b288ea8330c3e278e25dc5d98")
        self.assertEqual(planner.digest(protocol.direct_messages(self.systems)),
                         "ad0506f15fe6955f10fcf946a498f69a08a6c0b57d61cd0b19b16fa939083361")
        fixed = {d["id"]: [o["value"] for o in d["options"]] for d in self.dims}
        for run in planner.plan(config("reference"))["schedule"]:
            self.assertEqual(run, self.runs["reference", run["replicate"]])
            self.assertEqual(run["order"]["options"], fixed)
            self.assertIn(protocol.EXAMPLE, planner.render_step(run, 1)[0]["content"])

    def test_offline_default_and_matched_schedule(self):
        with patch("socket.socket", side_effect=AssertionError), patch.dict("os.environ", OPENROUTER_API_KEY=""):
            default = planner.plan(config("randomized"))
            self.assertEqual(default, planner.plan(config("randomized")))
        self.assertEqual(default["requestsPerModel"], {"randomized": 40})
        self.assertEqual(default["totalRequests"], 40)
        self.assertEqual(self.full["totalRequests"], 1080)
        self.assertEqual(len(self.runs), 20 * len(self.full["conditions"]))
        self.assertEqual(set(self.full["experiments"]), set(planner.EXPERIMENTS))
        self.assertEqual([self.runs["randomized", i] for i in range(1, 21)], default["schedule"])
        self.assertNotEqual(default["schedule"], planner.plan(dict(config("randomized"), seed="new"))["schedule"])
        fingerprint = default.pop("planHash")
        self.assertEqual(fingerprint, planner.digest(default))
        for key in ("dimensions", "direct"):
            self.assertGreater(len({tuple(run["order"][key]) for run in default["schedule"]}), 1)
        for (arm, i), run in self.runs.items():
            matched = self.runs["randomized", i]["order"]
            for key, sequence in run["order"].items():
                if arm != "reference" or key != "options":
                    self.assertEqual(sequence, matched[key])
            for step in run["requests"]:
                self.assertEqual(step["templateHash"], planner.digest(step["messages"]))

    def test_each_four_run_block_balances_positions_and_neighbors(self):
        for d in self.dims:
            values = [o["value"] for o in d["options"]]
            for start in range(1, 21, 4):
                rows = [self.runs["randomized", i]["order"]["options"][d["id"]] for i in range(start, start + 4)]
                for column in zip(*rows):
                    self.assertCountEqual(column, values)
                self.assertCountEqual([pair for row in rows for pair in zip(row, row[1:])],
                                      [(a, b) for a in values for b in values if a != b])

    def test_example_presence_identity_and_source_controls(self):
        identities = []
        for i in range(1, 21):
            def direct(arm):
                return self.runs[arm, i]["requests"][0]
            control = direct("no-example")["messages"][0]["content"]
            self.assertIsNone(direct("no-example")["exampleSystem"])
            self.assertNotIn("Example:", control)
            self.assertIn("Primary Text:", control)
            self.assertNotIn("Primary Text:", direct("names-only")["messages"][0]["content"])
            self.assertEqual(direct("randomized")["exampleSystem"], direct("epistemic")["exampleSystem"])
            for arm in ("randomized", "alternate"):
                step = direct(arm)
                identities.append(step["exampleSystem"])
                name = next(k for k, v in self.ids.items() if v == step["exampleSystem"])
                self.assertEqual(step["messages"][0]["content"].replace(protocol.example_for(name) + "\n", ""), control)
        self.assertCountEqual(identities, self.ids.values())

    def test_blind_control_and_strict_decoding(self):
        first = self.runs["blind", 1]["requests"][0]
        coded = self.runs["coded", 1]["requests"][0]
        self.assertEqual(first["answerKey"], coded["answerKey"])
        self.assertIn("Physicalism:", coded["messages"][1]["content"])
        self.assertNotIn("Physicalism:", first["messages"][1]["content"])
        key = first["answerKey"]
        answers = self.systems[0]["profile"]
        for bad in ["{}", json.dumps(answers), '{"ontology":"A","ontology":"B"}', '[]',
                    json.dumps(dict(json.loads(response(first, answers)), ontology="E"))]:
            with self.assertRaises(ValueError):
                protocol.decode_answers(bad, key)
        for run in self.runs.values():
            decoded = {}
            for request in run["requests"]:
                if request["task"] == "quiz":
                    decoded.update(protocol.decode_answers(response(request, answers), request["answerKey"]))
            if "dimensions" in run["order"]:
                self.assertEqual(decoded, answers)

    def test_reference_decoder_requires_exact_named_positions(self):
        key = self.runs["reference", 1]["requests"][1]["answerKey"]
        profile = self.systems[0]["profile"]
        self.assertEqual(protocol.decode_answers(json.dumps(profile), key), profile)
        for bad in [None, {}, [], {"ontology": "bad"}, dict(profile, more=True),
                    dict(profile, ontology=["Dualism"]), dict(profile, ontology="Dualism: text")]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                protocol.decode_answers(json.dumps(bad), key)

    def test_independent_questions_reject_extra_or_repeated_answers(self):
        questions = self.runs["independent", 1]["requests"]
        self.assertEqual(len(questions), 8)
        profile = self.systems[0]["profile"]
        for question in questions:
            key = question["answerKey"]
            self.assertEqual(len(key), 1)
            good = response(question, profile)
            duplicate = good[:-1] + "," + good[1:]
            for bad in ["{}", duplicate, json.dumps(profile), "[]", "malformed"]:
                with self.assertRaises(ValueError):
                    protocol.decode_answers(bad, key)
        with self.assertRaises(ValueError):
            protocol.decode_answers(response(questions[0], profile), questions[-1]["answerKey"])

    def test_invalid_catalogue_stops_planning_before_requests(self):
        spec = config("reference")
        def truncated(path):
            value = load_json(path)
            return value[:-1] if path.name == "dimensions.json" else value
        with patch.object(planner.scoring, "load_json", side_effect=truncated), self.assertRaises(ValueError):
            planner.plan(spec)

    def test_history_is_scoped_to_conversation(self):
        run = self.runs["conversation", 1]
        independent = self.runs["independent", 1]
        self.assertEqual(run["requests"], independent["requests"])
        earlier = [response(q, self.systems[0]["profile"]) for q in run["requests"][:2]]
        messages = planner.render_step(run, 3, earlier)
        self.assertEqual([m["role"] for m in messages], ["system", "user", "assistant", "user", "assistant", "user"])
        self.assertEqual([m["content"] for m in messages if m["role"] == "assistant"], earlier)
        self.assertEqual(len(planner.render_step(independent, 3)), 2)
        for case, history in [(independent, earlier), (run, earlier[:1]), (run, earlier[::-1])]:
            with self.assertRaises(ValueError):
                planner.render_step(case, 3, history)
        self.assertNotIn("personal views", planner.render_step(self.runs["epistemic", 1], 2)[0]["content"])

    def test_reject_invalid_studies_before_rendering(self):
        spec = config("methods")
        for override in [dict(study="archive-40"), dict(base="blind"), dict(seed=""), dict(replicates=True),
                         dict(replicates=5), dict(experiments=["labels", "labels"]), dict(experiments=["typo"]),
                         dict(models=[]), dict(models=spec["models"] * 2), dict(api_key="private")]:
            with self.subTest(override=override), self.assertRaises(ValueError):
                planner.plan(dict(spec, **override))

    def test_dry_run_replay_through_site_report(self):
        # Exercise real presentation orders and decoding with the 20 historical 40-system profiles.
        with (ROOT / "docs/review-2026/inferred-model-runs.csv").open() as stream:
            rows = [r for r in csv.DictReader(stream) if r["reference_commit"].startswith("f2dba48")]
        self.assertEqual(len(rows), 20)
        series = []
        for name in ("reference", "randomized"):
            runs = []
            for i, row in enumerate(rows, 1):
                run = self.runs[name, i]
                quiz = run["requests"][1]
                answers = {d["id"]: row["inferred_" + d["id"]] for d in self.dims}
                wire = response(quiz, answers)
                choice, _ = protocol.parse_direct(json.dumps(dict(system_choice=row["direct_choice"],
                                                                  explanation="Private mock.")), self.ids)
                runs.append(dict(replicate=i, evaluatedOn="2026-12-13", order=run["order"],
                                 answers=protocol.decode_answers(wire, quiz["answerKey"]),
                                 direct=dict(status="valid", system=self.ids[choice])))
            series.append(dict(study="dry-run", condition=name, version="claude-opus-4.6", revision=None,
                               protocol=self.full["conditions"][name]["protocol"], origin="recorded",
                               questionnaire=self.full["questionnaire"], catalogue=self.full["catalogue"], runs=runs))
        source = """
            const assert = require('node:assert/strict');
            const {archiveReport} = require('./scripts/ai-archive');
            const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
            const report = archiveReport({series: input});
            const original = report.series.find(s => s.study === 'archive-40');
            assert.equal(original.origin, 'reconstructed');
            assert.equal(report.series.length, 10);
            for (const simulated of report.series.slice(-2)) {
                assert.equal(simulated.origin, 'recorded');
                assert.deepEqual(simulated.runs.map(r => r.common), original.runs.map(r => r.common));
                assert.deepEqual(simulated.summary, original.summary);
            }
        """
        subprocess.run(["node", "-e", source], input=json.dumps(series), text=True, check=True, cwd=ROOT)
