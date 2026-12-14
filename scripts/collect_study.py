"""Dry-run, simulate or explicitly execute a planned study. Never publishes results."""
import argparse
import json
import os
from pathlib import Path
import sqlite3
import sys
import time

if __package__:
    from . import ai_journal as log, ai_protocol, ai_transport as transport, plan_study, scoring
else:
    import ai_journal as log
    import ai_protocol
    import ai_transport as transport
    import plan_study
    import scoring


STORE = plan_study.ROOT / ".ai-studies"
TRANSIENT = {408, 429, 500, 502, 503, 504}


class Paused(Exception):
    """Persistent state is safe to inspect when collection cannot continue."""


def decode(reply, request, systems):
    data = reply.data
    error = data.get("error")
    code = error.get("code") if isinstance(error, dict) else None
    if reply.status != 200 or error:
        if reply.status in TRANSIENT or code == "network" or (type(code) is int and code in TRANSIENT):
            return "retry", None, None
        return "halted", None, None
    choices = data.get("choices")
    if not isinstance(choices, list) or len(choices) != 1 or not isinstance(choices[0], dict):
        return "invalid", None, None
    choice = choices[0]
    message = choice.get("message")
    if not isinstance(message, dict):
        message = {}
    content = message.get("content")
    if not isinstance(content, str):
        content = None
    if message.get("refusal") or choice.get("finish_reason") == "content_filter":
        return "refused", content, None
    if choice.get("finish_reason") != "stop":
        return "incomplete", content, None
    try:
        if request["task"] == "quiz":
            result = ai_protocol.decode_answers(content, request["answerKey"])
        else:
            name, explanation = ai_protocol.parse_direct(content, systems)
            if not explanation.strip():
                raise ValueError("Missing explanation")
            result = dict(system=systems[name], explanation=explanation)
    except (ValueError, RecursionError):
        return "invalid", content, None
    return "valid", content, result


def accounting(reply):
    data = reply.data
    usage = data.get("usage")
    usage = usage if isinstance(usage, dict) else {}
    try:
        cost = transport.money(usage.get("cost"))
    except ValueError:
        cost = None
    # Never persist HTTP headers, exception text, hidden reasoning or raw error bodies.
    metadata = {k: data.get(k) for k in ("id", "model", "provider", "system_fingerprint")}
    metadata["usage"] = {k: usage.get(k) for k in ("prompt_tokens", "completion_tokens", "total_tokens", "cost")}
    if isinstance(data.get("error"), dict):
        metadata["errorCode"] = data["error"].get("code")
    choices = data.get("choices")
    if isinstance(choices, list) and choices and isinstance(choices[0], dict):
        metadata["finishReason"] = choices[0].get("finish_reason")
        msg = choices[0].get("message")
        if isinstance(msg, dict) and isinstance(msg.get("refusal"), str):
            metadata["refusal"] = msg["refusal"]
    return cost, metadata


def attempt_step(db, key, previous, body, req, systems, policy, send, used, cooldown):
    budget = transport.money(policy["budgetUsd"])
    reservation = transport.reserve(body)
    if previous and previous["payload_hash"] != plan_study.digest(body):
        raise Paused("Request changed since the previous attempt")
    while True:
        number = previous["number"] + 1 if previous else 1
        if number > policy["maxAttempts"]:
            raise Paused("Attempt limit reached for a halted request")
        if used + reservation > budget:
            raise Paused("Next request would exceed the local budget")
        if cooldown:
            wait = cooldown - time.time()
            if wait > 60:
                raise Paused(f"Provider requested a longer delay. Resume in {int(wait)+1} seconds.")
            if wait > 0:
                time.sleep(wait)
        log.begin_attempt(db, key, number, body, reservation)
        reply = send(body, req)
        status, content, result = decode(reply, req, systems)
        charged, metadata = accounting(reply)
        used += charged if charged is not None else reservation
        retry_at = time.time() + reply.retry_after if reply.retry_after else None
        if status == "retry":
            if number == policy["maxAttempts"]:
                status = "exhausted"
            else:
                # A busy route needs more time to recover than a dropped connection.
                base = 5 if reply.status == 429 else 1
                retry_at = time.time() + max(reply.retry_after, base * 2 ** (number - 1))
        log.finish_attempt(db, key, number, status, reply=reply, charged=charged, metadata=metadata,
                           content=content, result=result, retry_at=retry_at)
        if charged is not None and charged > reservation:
            raise Paused("Provider charge exceeded its reserve. Review pricing before a new study.")
        if status == "halted":
            raise Paused(f"Request halted (HTTP {reply.status}). Check the route and account.")
        if status == "retry":
            previous = log.latest(db, key)
            cooldown = retry_at
            continue
        if charged is None and status != "exhausted":
            raise Paused("Provider omitted a valid cost. Review pricing before a new study.")
        return status, content, used, retry_at


def execute(db, plan, policy, send, *, skip_uncertain=False, progress=None, max_steps=None):
    """Commit the reservation first. A process interruption can never silently resubmit a call."""
    pending = db.execute("SELECT request_id, number FROM attempts WHERE status='pending'").fetchall()
    if pending and not skip_uncertain:
        raise Paused("An interrupted request may have been billed. Inspect status, then resume with "
                     "--skip-uncertain to retain its reserve and skip it.")
    for row in pending:
        log.finish_attempt(db, row["request_id"], row["number"], "uncertain")
    if db.execute("SELECT 1 FROM attempts WHERE charged > reserved OR "
                  "(http_status=200 AND charged IS NULL AND status NOT IN ('retry','exhausted','halted'))").fetchone():
        raise Paused("Unverified pricing from a previous reply. Review the journal before a new study.")
    cooldown = db.execute("SELECT max(retry_at) FROM attempts").fetchone()[0]
    ledger = log.spending(db)
    used = ledger["chargedNanoUsd"] + ledger["unresolvedNanoUsd"]
    for run in plan["schedule"]:
        for model in plan["models"]:
            conversation = plan["conditions"][run["condition"]]["mode"] == "conversation"
            earlier = []
            for req in run["requests"]:
                step = req["step"]
                key = log.request_id(plan, model, run, step)
                previous = log.latest(db, key)
                if previous and previous["status"] not in ("retry", "halted"):
                    if conversation:
                        if previous["status"] != "valid":
                            break
                        earlier.append(previous["content"])
                    continue
                messages = plan_study.render_step(run, step, earlier)
                body = transport.payload(model, messages, policy)
                status, content, used, cooldown = attempt_step(
                    db, key, previous, body, req, plan["systemIds"], policy, send, used, cooldown)
                if progress:
                    progress(key, status, used)
                if max_steps is not None:
                    max_steps -= 1
                    if max_steps == 0:
                        return
                if conversation:
                    if status != "valid":
                        break
                    earlier.append(content)


def estimate(plan, policy):
    total = 0
    for model in plan["models"]:
        for run in plan["schedule"]:
            earlier = []
            for req in run["requests"]:
                messages = plan_study.render_step(run, req["step"], earlier)
                total += transport.reserve(transport.payload(model, messages, policy))
                if run["condition"] == "conversation":
                    earlier.append(transport.simulate(req, plan["systemIds"]).data["choices"][0]["message"]["content"])
    return total


def summarize(snapshot):
    unit = transport.NANO
    print(f"{snapshot['study']} ({snapshot['mode']}) · {snapshot['completed']}/{snapshot['planned']} "
          f"steps finalized · {snapshot['attempts']} attempts")
    print(" · ".join(f"{status} {count}" for status, count in sorted(snapshot["statuses"].items())))
    print(f"Reported USD {snapshot['chargedNanoUsd']/unit:.9f} · unresolved reserves USD "
          f"{snapshot['unresolvedNanoUsd']/unit:.9f}")
    for version in sorted({r["version"] for r in snapshot["runs"]}):
        group = [r for r in snapshot["runs"] if r["version"] == version]
        for condition in sorted({r["condition"] for r in group}):
            runs = [r for r in group if r["condition"] == condition]
            counts = [f"{key} {sum(bool(r[key]) for r in runs)}/{len(runs)}"
                      for key in ("answers", "direct") if key in runs[0]]
            print(f"  {version} / {condition} · " + " · ".join(counts))


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("study", type=Path)
    parser.add_argument("--policy", type=Path, required=True)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Preview requests and reserves (default)")
    mode.add_argument("--simulate", action="store_true", help="Run locally with synthetic responses")
    mode.add_argument("--live", action="store_true", help="Send billable requests, except with --status")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--resume", action="store_true")
    action.add_argument("--status", action="store_true", help="Inspect saved outcomes offline")
    parser.add_argument("--json", action="store_true", help="Private normalized results with --status")
    parser.add_argument("--skip-uncertain", action="store_true", help="Skip interrupted attempts on resume")
    parser.add_argument("--max-steps", type=int, help="Pause after this many newly finalized steps")
    args = parser.parse_args()
    if args.max_steps is not None and (args.max_steps < 1 or args.status or not (args.live or args.simulate)):
        parser.error("--max-steps requires a positive count and collection mode")
    if (args.json and not args.status) or (args.skip_uncertain and not args.resume):
        parser.error("--json requires --status, --skip-uncertain requires --resume")
    try:
        plan = plan_study.plan(scoring.load_json(args.study))
        policy = transport.resolve_policy(plan, scoring.load_json(args.policy))
        if not (args.simulate or args.live):
            if args.status or args.resume:
                parser.error("Specify the study mode with --simulate or --live")
            reserve = estimate(plan, policy)
            print(f"Offline · {plan['totalRequests']} steps · up to {plan['totalRequests'] * policy['maxAttempts']} "
                  f"attempts · 0 sent")
            print(f"Requested output limit {policy['maxTokens']:,} tokens per call")
            print(f"Estimated first-pass reserve USD {reserve/transport.NANO:.9f} · budget USD {policy['budgetUsd']}")
            print("Plan", plan["planHash"], "· policy", plan_study.digest(policy))
            return
        mode = "live" if args.live else "simulation"
        if args.live and not args.status:
            for model in plan["models"]:
                if model["model"].lower().startswith("example/"):
                    parser.error("Placeholder models cannot run live")
                if model["revision"] is not None and model["revision"] != model["model"]:
                    parser.error("Use the exact revision's routable model ID or leave revision null")
            key = os.environ.get("OPENROUTER_API_KEY", "").strip()
            if not key or not key.isascii() or not key.isprintable():
                parser.error("Set OPENROUTER_API_KEY for live collection")
        with log.journal(STORE, plan, policy, mode, resume=args.resume, read=args.status) as db:
            if not args.status:
                def dispatch(body, request):
                    if args.live:
                        return transport.send(body, key)
                    return transport.simulate(request, plan["systemIds"])
                def progress(request_id, status, used):
                    print(f"{request_id} · {status} · USD {used/transport.NANO:.9f} including reserves",
                          file=sys.stderr, flush=True)

                execute(db, plan, policy, dispatch, skip_uncertain=args.skip_uncertain,
                        progress=progress if args.live else None, max_steps=args.max_steps)
            snapshot = log.snapshot(db, plan, policy, mode)
            if args.json:
                print(json.dumps(snapshot, ensure_ascii=False))
            else:
                summarize(snapshot)
    except (OSError, ValueError, sqlite3.Error, Paused) as error:
        parser.error(str(error))
    except KeyboardInterrupt:
        sys.exit("Interrupted. Inspect the journal with --status before resuming.")


if __name__ == "__main__":
    main()
