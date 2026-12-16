"""Offline tests of the transport, billing guards, recovery and private results."""
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
import json
from pathlib import Path
import sqlite3
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import ai_journal as journal
import ai_transport as transport
import collect_study as collector
import plan_study
from scoring import load_json


def study(**changes):
    return plan_study.plan(dict(load_json(ROOT / "studies/randomized.json"), replicates=4, **changes))


class CollectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = study()

    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.policy = load_json(ROOT / "studies/example-policy.json")
        self.mode = "simulation"

    def open(self, **kwargs):
        return journal.journal(self.folder, self.plan, self.policy, self.mode, **kwargs)

    def reply(self, body, request):
        return transport.simulate(request, self.plan["systemIds"])

    def results(self):
        with self.open(read=True) as db:
            return journal.snapshot(db, self.plan, self.policy, self.mode)

    def test_v2_partial_study_resumes_with_eleven_answers(self):
        self.plan = plan_study.plan(load_json(ROOT / "studies/v2/preview.json"))
        with self.open() as db:
            collector.execute(db, self.plan, self.policy, self.reply, max_steps=3)
        partial = self.results()
        self.assertEqual(len(partial["runs"][0]["answers"]), 11)
        self.assertIsNone(partial["runs"][1]["answers"])
        self.assertIsNotNone(partial["runs"][1]["direct"])
        with self.open(resume=True) as db:
            collector.execute(db, self.plan, self.policy, self.reply)
        final = self.results()
        self.assertEqual(final["attempts"], 40)
        self.assertTrue(all(len(r["answers"]) == 11 for r in final["runs"]))

    def test_preflight_counts_towards_the_final_sample(self):
        self.plan = study(base="revised")
        with self.open() as db:
            collector.execute(db, self.plan, self.policy, self.reply, max_steps=2)
        first = self.results()
        self.assertEqual(first["completed"], 2)
        with self.open(resume=True) as db:
            collector.execute(db, self.plan, self.policy, self.reply)
        done = self.results()
        self.assertEqual(done["attempts"], 8)
        self.assertEqual(first["runs"][0], done["runs"][0])

    def test_mocked_failure_restart_and_duplicate_protection(self):
        with self.open() as db, patch("time.sleep", side_effect=KeyboardInterrupt):
            first = Mock(return_value=transport.Reply(429, {}, 15))
            with self.assertRaises(KeyboardInterrupt):
                collector.execute(db, self.plan, self.policy, first)
        self.assertEqual(self.results()["statuses"], {"retry": 1, "unstarted": 7})
        again = Mock(side_effect=self.reply)
        with self.open(resume=True) as db, patch("time.sleep") as wait:
            collector.execute(db, self.plan, self.policy, again)
            self.assertGreater(wait.call_args.args[0], 10)
            self.assertEqual(first.call_args, again.call_args_list[0])
        done = self.results()
        self.assertEqual(done["completed"], 8)
        self.assertEqual(done["attempts"], 9)
        self.assertGreater(done["unresolvedNanoUsd"], 0)
        self.assertEqual(len(done["runs"]), 4)
        for run in done["runs"]:
            self.assertEqual(len(run["answers"]), 8)
            self.assertEqual(run["direct"]["explanation"], "Synthetic test response.")
        with self.open(resume=True) as db:
            collector.execute(db, self.plan, self.policy, Mock(side_effect=AssertionError))
        self.assertEqual(self.results(), done)
        with self.assertRaisesRegex(ValueError, "already exists"), self.open():
            pass

    def test_in_flight_interruption_requires_explicit_skip(self):
        with self.open() as db, self.assertRaises(KeyboardInterrupt):
            collector.execute(db, self.plan, self.policy, Mock(side_effect=KeyboardInterrupt))
        self.assertEqual(self.results()["statuses"]["pending"], 1)
        with self.open(resume=True) as db:
            with self.assertRaisesRegex(collector.Paused, "interrupted request"):
                collector.execute(db, self.plan, self.policy, Mock(side_effect=AssertionError))
            collector.execute(db, self.plan, self.policy, self.reply, skip_uncertain=True)
        done = self.results()
        self.assertEqual(done["attempts"], 8)
        self.assertIsNone(done["runs"][0]["direct"])
        self.assertIsNotNone(done["runs"][0]["answers"])
        self.assertGreater(done["unresolvedNanoUsd"], 0)
        self.assertEqual(done["statuses"], {"uncertain": 1, "valid": 7})

    def test_refusals_bad_json_and_partial_quizzes_do_not_trigger_retries(self):
        def send(body, request):
            reply = self.reply(body, request)
            choice = reply.data["choices"][0]
            if request["task"] == "quiz":
                choice["message"]["content"] = '{"ontology":"Idealism"}'
            return reply
        with self.open() as db:
            collector.execute(db, self.plan, self.policy, send)
        done = self.results()
        self.assertEqual(done["statuses"], {"invalid": 4, "valid": 4})
        self.assertEqual(done["attempts"], 8)
        for run in done["runs"]:
            self.assertIsNone(run["answers"])
            self.assertIsNotNone(run["direct"])

    def test_invalid_direct_choices_preserve_the_quiz_without_retries(self):
        self.plan = study(base="revised")
        invalid = iter([
            '{"system_choice":"Unknown","explanation":"Rejected"}',
            '{"system_choice":"Deism","explanation":"  "}',
            '{"system_choice":"Deism","system_choice":"Deism","explanation":"Duplicate"}',
            '{"system_choice":"Deism","explanation":"Extra","other":true}',
        ])

        def send(body, request):
            reply = self.reply(body, request)
            if request["task"] == "direct":
                reply.data["choices"][0]["message"]["content"] = next(invalid)
            return reply

        with self.open() as db:
            collector.execute(db, self.plan, self.policy, send)
        done = self.results()
        self.assertEqual(done["attempts"], 8)
        self.assertEqual(done["statuses"], {"invalid": 4, "valid": 4})
        for run in done["runs"]:
            self.assertIsNone(run["direct"])
            self.assertEqual(len(run["answers"]), 8)

    def test_conversations_replay_valid_history_and_block_after_refusal(self):
        self.plan = study(experiments=["context"])
        def send(body, request):
            reply = self.reply(body, request)
            if len(body["messages"]) == 4:
                reply.data["choices"][0]["message"] = {"refusal": "Cannot answer."}
            return reply
        with self.open() as db:
            collector.execute(db, self.plan, self.policy, send)
            collector.execute(db, self.plan, self.policy, Mock(side_effect=AssertionError))
        result = self.results()
        self.assertEqual(result["statuses"], {"refused": 4, "blocked": 24, "valid": 44})
        self.assertEqual(result["completed"], result["planned"])
        for row in result["runs"]:
            if row["condition"] != "randomized":
                self.assertNotIn("direct", row)
                self.assertEqual(row["answers"] is None, row["condition"] == "conversation")

    def test_plan_and_policy_locked_even_after_restart(self):
        with self.open():
            with self.assertRaises(sqlite3.OperationalError), self.open(resume=True):
                pass
        self.plan = study(seed="changed")
        with self.assertRaisesRegex(ValueError, "changed"), self.open(resume=True):
            pass
        self.plan = study()
        self.policy["maxTokens"] += 1
        with self.assertRaisesRegex(ValueError, "changed"), self.open(resume=True):
            pass
        self.mode = "live"
        with self.assertRaisesRegex(ValueError, "No such"), self.open(resume=True):
            pass

    def test_costs_persist_across_resume_and_never_start_an_unfunded_attempt(self):
        self.policy["routes"]["demo-a"].update(prompt=0, completion=0, request=0.1)
        self.policy["budgetUsd"] = 0.2
        def send(body, request):
            reply = self.reply(body, request)
            reply.data["usage"]["cost"] = 0.1
            return reply
        for resume in (False, True):
            with self.open(resume=resume) as db, self.assertRaisesRegex(collector.Paused, "budget"):
                collector.execute(db, self.plan, self.policy, send)
            snapshot = self.results()
            self.assertEqual(snapshot["chargedNanoUsd"], 200_000_000)
            self.assertEqual(snapshot["attempts"], 2)
        self.assertEqual(transport.money(0.0000000001), 1)

    def test_missing_success_cost_or_excess_charge_stops_further_calls(self):
        for cost in (None, 1):
            self.plan = study(study=f"pricing-{int(bool(cost))}")
            def send(body, request):
                reply = self.reply(body, request)
                reply.data["usage"] = {"cost": cost}
                return reply
            for resume in (False, True):
                with self.open(resume=resume) as db, self.assertRaises(collector.Paused):
                    collector.execute(db, self.plan, self.policy, send)
                self.assertEqual(self.results()["attempts"], 1)

    def test_retry_bound_and_fatal_errors(self):
        self.policy["maxAttempts"] = 2
        with self.open() as db, patch("time.sleep"):
            replies = [transport.Reply(503, {})] * 2 + [transport.Reply(401, {})]
            with self.assertRaisesRegex(collector.Paused, "401"):
                collector.execute(db, self.plan, self.policy, Mock(side_effect=replies))
        snapshot = self.results()
        self.assertEqual(snapshot["statuses"], {"exhausted": 1, "halted": 1, "unstarted": 6})
        self.assertEqual(snapshot["attempts"], 3)

    def test_rate_limits_back_off_before_using_more_attempts(self):
        limited = transport.Reply(429, {})
        send = Mock(side_effect=[limited, limited, self.reply(None, self.plan["schedule"][0]["requests"][0])])
        with self.open() as db, patch("time.time", return_value=100), patch("time.sleep") as wait:
            collector.execute(db, self.plan, self.policy, send, max_steps=1)
        self.assertEqual([call.args[0] for call in wait.call_args_list], [5, 10])

    def test_retry_after_survives_restart_even_when_attempts_are_exhausted(self):
        self.policy["maxAttempts"] = 1
        send = Mock(return_value=transport.Reply(429, {}, 120))
        for resume in (False, True):
            with self.open(resume=resume) as db, self.assertRaisesRegex(collector.Paused, "longer delay"):
                collector.execute(db, self.plan, self.policy, send)
        self.assertEqual(send.call_count, 1)

    def test_conversation_resumes_using_exact_saved_turns(self):
        self.plan = study(experiments=["context"])
        sent = []
        def interrupt(body, req):
            if len(body["messages"]) == 4:
                sent.append(body)
                return transport.Reply(503, {})
            return self.reply(body, req)
        with self.open() as db, patch("time.sleep", side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            collector.execute(db, self.plan, self.policy, interrupt)
        send = Mock(side_effect=self.reply)
        with self.open(resume=True) as db, patch("time.sleep"):
            collector.execute(db, self.plan, self.policy, send)
        self.assertEqual(send.call_args_list[0].args[0], sent[0])
        self.assertEqual(self.results()["statuses"], {"valid": 72})

    def test_default_output_limit_is_frozen_and_explicit_limits_survive(self):
        policy = dict(self.policy)
        policy.pop("maxTokens")
        resolved = transport.resolve_policy(self.plan, policy)
        self.assertEqual(resolved, self.policy)
        self.assertEqual(resolved["maxTokens"], 8192)
        self.assertNotIn("maxTokens", policy)
        model = self.plan["models"][0]
        old = transport.resolve_policy(self.plan, dict(policy, maxTokens=2048))
        current = transport.payload(model, [], resolved)
        prior = transport.payload(model, [], old)
        self.assertEqual(current["max_tokens"], 8192)
        self.assertEqual(prior["max_tokens"], 2048)
        self.assertGreater(transport.reserve(current), transport.reserve(prior))

    def test_prompt_only_json_changes_only_the_wire_format(self):
        plan = plan_study.plan(load_json(ROOT / 'studies/v2/preview.json'))
        model = plan["models"][0]
        policy = transport.resolve_policy(plan, self.policy)
        route = policy["routes"]["demo-a"]
        alternative = dict(policy, routes={"demo-a": dict(route, responseFormat="prompt-only")})
        transport.validate_policy(plan, alternative)
        for req in plan["schedule"][0]["requests"]:
            expected = transport.payload(model, req["messages"], policy)
            self.assertEqual(expected.pop("response_format"), {"type": "json_object"})
            self.assertEqual(transport.payload(model, req["messages"], alternative), expected)
            reply = transport.simulate(req, plan["systemIds"])
            reply.data["choices"][0]["message"]["content"] = "invalid"
            self.assertEqual(collector.decode(reply, req, plan["systemIds"])[0], "invalid")
        with self.assertRaises(ValueError):
            transport.validate_policy(self.plan, alternative)
        alternative["routes"]["demo-a"]["responseFormat"] = "other"
        with self.assertRaises(ValueError):
            transport.validate_policy(plan, alternative)

    def test_gpt5_uses_the_same_schedule_and_reserve_with_azure_token_parameter(self):
        plan = plan_study.plan(load_json(ROOT / "studies/v2/gpt-5.json"))
        reference = plan_study.plan(load_json(ROOT / "studies/v2/gpt-5.1.json"))
        self.assertEqual(plan["schedule"], reference["schedule"])
        policy = transport.resolve_policy(plan, load_json(ROOT / "studies/v2/gpt-5-policy.json"))
        route = policy["routes"]["gpt-5"]
        default = dict(route)
        default.pop("tokenLimitParameter")
        for req in plan["schedule"][0]["requests"]:
            model = plan["models"][0]
            body = transport.payload(model, req["messages"], policy)
            original = transport.payload(model, req["messages"], dict(policy, routes={"gpt-5": default}))
            self.assertEqual(transport.reserve(body), transport.reserve(original))
            self.assertEqual(body.pop("max_completion_tokens"), 8192)
            self.assertEqual(original.pop("max_tokens"), 8192)
            self.assertEqual(body, original)
        with self.assertRaises(ValueError):
            transport.validate_policy(dict(plan, questionnaire="v1"), policy)
        with self.assertRaises(ValueError):
            transport.validate_policy(plan, dict(policy, routes={"gpt-5": dict(route, tokenLimitParameter="other")}))

    def test_validation(self):
        for changes in [dict(maxAttempts=0), dict(maxTokens=True), dict(budgetUsd=-1),
                        dict(budgetUsd=float("nan")), dict(routes={}), dict(apiKey="no")]:
            with self.assertRaises(ValueError):
                transport.validate_policy(self.plan, dict(self.policy, **changes))
        for changes in [dict(provider=""), dict(prompt=-1), dict(request=float("inf"))]:
            route = dict(self.policy["routes"]["demo-a"], **changes)
            with self.assertRaises(ValueError):
                transport.validate_policy(self.plan, dict(self.policy, routes={"demo-a": route}))

    @patch("ai_transport.http.client.HTTPSConnection")
    def test_single_http_request_uses_pinned_route_and_excludes_private_metadata(self, connection):
        reply = connection.return_value.getresponse.return_value
        reply.status = 200
        reply.getheader.return_value = ""
        def send(body, request):
            result = self.reply(body, request)
            result.data.update(id="req-test", model="example/model-a", provider="Example")
            result.data["choices"][0]["message"]["reasoning"] = "do not retain"
            reply.read.return_value = json.dumps(result.data).encode()
            return transport.send(body, "secret-token")
        with self.open() as db:
            collector.execute(db, self.plan, self.policy, send)
            entry = db.execute("SELECT * FROM attempts LIMIT 1").fetchone()
            self.assertEqual(json.loads(entry["metadata"])["id"], "req-test")
        self.assertEqual(connection.call_count, 8)
        method, endpoint, raw, headers = connection.return_value.request.call_args.args
        self.assertEqual((method, endpoint), ("POST", "/api/v1/chat/completions"))
        self.assertEqual(headers["Authorization"], "Bearer secret-token")
        body = json.loads(raw)
        self.assertEqual(body["provider"]["only"], ["example"])
        self.assertFalse(body["provider"]["allow_fallbacks"])
        self.assertNotIn(b"answerKey", raw)
        self.assertNotIn(b"planHash", raw)
        store = next(self.folder.rglob("*.sqlite3")).read_bytes()
        self.assertNotIn(b"secret-token", store)
        self.assertNotIn(b"do not retain", store)

    def test_cli_offline_simulation_and_no_live_placeholders(self):
        args = ["collect_study.py", str(ROOT / "studies/pilot.json"), "--policy",
                str(ROOT / "studies/example-policy.json")]
        def main(*options):
            output = StringIO()
            with patch.object(sys, "argv", args + list(options)), redirect_stdout(output), redirect_stderr(output):
                collector.main()
            return output.getvalue()
        with patch.object(collector, "STORE", self.folder), patch("socket.socket", side_effect=AssertionError):
            self.assertIn("0 sent", main())
            self.assertEqual(list(self.folder.iterdir()), [])
            with self.assertRaises(SystemExit):
                main("--live")
            self.assertIn("160/160", main("--simulate"))
            self.assertIn("160 attempts", main("--simulate", "--resume"))
            output = json.loads(main("--simulate", "--status", "--json"))
            self.assertEqual(output["mode"], "simulation")
            self.assertEqual(output["attempts"], 160)
