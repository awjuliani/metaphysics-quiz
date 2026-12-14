"""Exercise the journal-to-candidate path with throwaway journals and a mock transport."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import ai_journal
import ai_transport
import collect_study
import plan_study
import review_study
import scoring


class ReviewTests(unittest.TestCase):
    def collect(self, mode, experiments, base="randomized"):
        config = scoring.load_json(ROOT / "studies/randomized.json")
        config.update(study="test-study", base=base, replicates=4, experiments=experiments)
        config["models"][0]["model"] = "test/fixture"
        plan = plan_study.plan(config)
        policy = scoring.load_json(ROOT / "studies/example-policy.json")
        def send(body, request):
            reply = ai_transport.simulate(request, plan["systemIds"])
            reply.data["provider"] = "test-only"
            return reply
        with TemporaryDirectory() as tmp:
            with ai_journal.journal(Path(tmp), plan, policy, mode) as db:
                collect_study.execute(db, plan, policy, send)
            return review_study.read_study(Path(tmp), plan, policy, mode)

    def evaluate(self, snapshot, checks):
        runner = """
            const assert = require('node:assert/strict');
            const {review, prepare} = require('./scripts/ai-review');
            const data = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
            const result = review(data, []);
            const choices = structuredClone(result.decisions);
        """
        subprocess.run(["node", "-e", runner + checks], cwd=ROOT, input=json.dumps(snapshot), text=True, check=True)

    def test_experiments_scored_without_inventing_denominators(self):
        snapshot = self.collect("simulation", ["labels", "example"])
        self.evaluate(snapshot, """
            const get = name => result.analysis.find(a => a.condition === name);
            assert.equal(get('blind').validQuizzes, 4);
            assert.equal(get('blind').direct, undefined);
            assert.equal(get('no-example').direct.valid, 4);
            assert.equal(get('no-example').validQuizzes, undefined);
            assert.deepEqual(get('blind').scores, get('coded').scores);
            assert.throws(() => prepare(result, choices, []), /Simulation/);
        """)

    def test_revised_candidate_preserves_a_menu_without_an_example(self):
        snapshot = self.collect("live", [], "revised")
        self.evaluate(snapshot, """
            Object.assign(choices.models[0], {family:'test', label:'New model', releaseOrder: 1});
            choices.approved = true;
            for (const q of Object.values(choices.quotes)) q.decision = 'withhold';
            const candidate = prepare(result, choices, []);
            const series = JSON.parse(candidate.files['data/ai-v1.json']).series.at(-1);
            assert.equal(series.protocol, 'revised-1');
            assert.equal(series.summary.validQuizzes, 4);
            assert.ok(series.runs.every(r => r.exampleSystem === null));
        """)

    def test_mock_new_model_through_private_review_and_candidate(self):
        snapshot = self.collect("live", [])
        self.evaluate(snapshot, """
            assert.equal(result.blockers.length, 0);
            assert.equal(data.runs[0].steps[0].observed.provider, 'test-only');
            Object.assign(choices.models[0], {family:'test', label:'New model', releaseOrder: 1});
            choices.approved = true;
            for (const q of Object.values(choices.quotes)) q.decision = 'withhold';
            const candidate = prepare(result, choices, []);
            const report = JSON.parse(candidate.files['data/ai-v1.json']);
            assert.equal(report.models.length, 9);
            assert.equal(report.series.at(-1).summary.direct.valid, 4);
            assert.equal(report.series.at(-1).runs.length, 4);
            assert.doesNotMatch(JSON.stringify(candidate), /Synthetic test|test-only|policyHash|metadata/);
        """)
