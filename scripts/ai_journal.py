"""A local study has a frozen plan and one durable entry per transport attempt."""
from collections import Counter
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import os
import sqlite3

if __package__:
    from .plan_study import digest
else:
    from plan_study import digest


def now():
    return datetime.now(timezone.utc).isoformat()


def request_id(plan, model, run, step):
    # Component IDs are validated by the planner and cannot include slashes.
    return "/".join([plan["study"], run["condition"], model["version"], str(run["replicate"]), str(step)])


@contextmanager
def journal(folder, plan, policy, mode, *, resume=False, read=False):
    """SQLite retains the writer lock between commits, including during network I/O."""
    path = folder / mode / (plan["study"] + ".sqlite3")
    if not (resume or read):
        path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        try:
            os.close(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
        except FileExistsError:
            raise ValueError("Study already exists. Use resume or a new study ID.") from None
    if path.is_symlink() or not path.is_file():
        raise ValueError("No such local study")
    db = sqlite3.connect(path.as_uri() + ("?mode=ro" if read else "?mode=rw"), uri=True, timeout=0)
    db.row_factory = sqlite3.Row
    try:
        if not read:
            db.execute("PRAGMA locking_mode=EXCLUSIVE")
            db.execute("PRAGMA synchronous=FULL")
            db.execute("BEGIN EXCLUSIVE")
        manifest = dict(schema=1, mode=mode, plan=plan, policy=policy)
        if resume or read:
            stored = json.loads(db.execute("SELECT manifest FROM study").fetchone()[0])
            if digest(stored) != digest(manifest):
                raise ValueError("The plan, execution mode or policy changed since collection began")
        else:
            db.execute("CREATE TABLE study(manifest TEXT NOT NULL)")
            db.execute("INSERT INTO study VALUES (?)", (json.dumps(manifest, allow_nan=False),))
            db.execute("""CREATE TABLE attempts(
                request_id TEXT NOT NULL, number INTEGER NOT NULL, started TEXT NOT NULL, ended TEXT,
                payload TEXT NOT NULL, payload_hash TEXT NOT NULL, reserved INTEGER NOT NULL,
                charged INTEGER, status TEXT NOT NULL, http_status INTEGER, metadata TEXT,
                content TEXT, result TEXT, retry_at REAL, PRIMARY KEY(request_id, number))""")
        db.commit()
        yield db
    finally:
        db.close()


def begin_attempt(db, key, number, body, reservation):
    with db:
        db.execute("""INSERT INTO attempts(request_id, number, started, payload, payload_hash, reserved, status)
                      VALUES (?, ?, ?, ?, ?, ?, 'pending')""",
                   (key, number, now(), json.dumps(body), digest(body), reservation))


def finish_attempt(db, key, number, status, *, reply=None, charged=None, result=None,
                   content=None, metadata=None, retry_at=None):
    with db:
        updated = db.execute("""UPDATE attempts SET ended=?, status=?, http_status=?, charged=?, metadata=?,
                            content=?, result=?, retry_at=? WHERE request_id=? AND number=? AND status='pending'""",
                             (now(), status, reply.status if reply else None, charged,
                              json.dumps(metadata), content, json.dumps(result), retry_at, key, number))
        if updated.rowcount != 1:
            raise ValueError("Unexpected attempt state")


def spending(db):
    row = db.execute("""SELECT count(*), coalesce(sum(charged),0),
                      coalesce(sum(CASE WHEN charged IS NULL THEN reserved ELSE 0 END),0)
                      FROM attempts""").fetchone()
    return dict(attempts=row[0], chargedNanoUsd=row[1], unresolvedNanoUsd=row[2])


def latest(db, key):
    return db.execute("SELECT * FROM attempts WHERE request_id=? ORDER BY number DESC LIMIT 1", (key,)).fetchone()


def snapshot(db, plan, policy, mode):
    """One private outcome per scheduled run. Never count retries or invent omitted tasks."""
    rows = []
    statuses = Counter()
    for model in plan["models"]:
        for run in plan["schedule"]:
            item = dict(version=model["version"], condition=run["condition"], replicate=run["replicate"],
                        steps=[], order=run["order"])
            answers = {}
            blocked = False
            conversation = plan["conditions"][run["condition"]]["mode"] == "conversation"
            for req in run["requests"]:
                key = request_id(plan, model, run, req["step"])
                attempt = latest(db, key)
                status = attempt["status"] if attempt else ("blocked" if blocked else "unstarted")
                statuses[status] += 1
                if conversation and status in ("invalid", "incomplete", "refused", "uncertain", "exhausted"):
                    blocked = True
                item["steps"].append(dict(request=key, task=req["task"], status=status,
                                          attempts=attempt["number"] if attempt else 0,
                                          ended=attempt["ended"] if attempt else None))
                result = json.loads(attempt["result"]) if status == "valid" else None
                if req["task"] == "direct":
                    item["direct"] = result
                elif result:
                    answers.update(result)
            if "dimensions" in run["order"]:
                item["answers"] = answers if answers.keys() == set(run["order"]["dimensions"]) else None
            rows.append(item)
    completed = sum(n for status, n in statuses.items() if status not in ("pending", "unstarted", "retry", "halted"))
    return dict(study=plan["study"], mode=mode, planHash=plan["planHash"], policyHash=digest(policy),
                completed=completed, statuses=dict(statuses), planned=plan["totalRequests"], runs=rows, **spending(db))
