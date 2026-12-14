"""Read a frozen collection journal and send a private snapshot to the offline scorer."""
import argparse
import json
from pathlib import Path
import sqlite3
import subprocess
import sys

if __package__:
    from . import ai_journal, ai_transport, collect_study, plan_study, scoring
else:
    import ai_journal
    import ai_transport
    import collect_study
    import plan_study
    import scoring


def read_study(folder, plan, policy, mode):
    policy = ai_transport.resolve_policy(plan, policy)
    with ai_journal.journal(folder, plan, policy, mode, read=True) as db:
        snapshot = ai_journal.snapshot(db, plan, policy, mode)
        for run in snapshot["runs"]:
            for step in run["steps"]:
                if not step["attempts"]:
                    continue
                attempt = ai_journal.latest(db, step["request"])
                metadata = json.loads(attempt["metadata"] or "null") or {}
                step["observed"] = {k: metadata.get(k) for k in ("model", "provider", "system_fingerprint")}
        # The example is part of the presentation, independent of the model's actual selection.
        prompts = {(r["condition"], r["replicate"]): r for r in plan["schedule"]}
        for run in snapshot["runs"]:
            if "direct" in run:
                scheduled = prompts[run["condition"], run["replicate"]]
                run["exampleSystem"] = scheduled["requests"][0]["exampleSystem"]
        snapshot.update(models=plan["models"], conditions=plan["conditions"], experiments=plan["experiments"],
                        base=plan["base"], replicates=plan["replicates"], questionnaire=plan["questionnaire"],
                        catalogue=plan["catalogue"], policy=policy)
        return snapshot


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("study", type=Path)
    parser.add_argument("--policy", type=Path, required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--simulate", action="store_true")
    mode.add_argument("--live", action="store_true", help="Read the live journal offline. No API calls.")
    parser.add_argument("--prepare", type=Path, metavar="DECISIONS", help="Prepare a reviewed candidate locally")
    args = parser.parse_args()
    try:
        plan = plan_study.plan(scoring.load_json(args.study))
        policy = scoring.load_json(args.policy)
        snapshot = read_study(collect_study.STORE, plan, policy, "live" if args.live else "simulation")
        data = {"snapshot": snapshot}
        if args.prepare:
            data["decisions"] = scoring.load_json(args.prepare)
        result = subprocess.run(["node", str(Path(__file__).with_name("ai-review.js"))],
                                input=json.dumps(data, allow_nan=False), text=True)
        return result.returncode
    except (ValueError, OSError, sqlite3.Error) as error:
        parser.error(str(error))


if __name__ == "__main__":
    sys.exit(main())
