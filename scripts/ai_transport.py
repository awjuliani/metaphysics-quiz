"""One bounded OpenRouter request per call. All persistence and retries live upstream."""
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_CEILING
import http.client
import json
import re
import ssl

if __package__:
    from .scoring import unique_keys
else:
    from scoring import unique_keys


NANO = 1_000_000_000
MAX_RECEIVED = 2 * 1024 * 1024
DEFAULT_MAX_TOKENS = 8192


def money(value):
    """Round charges up to whole billionths of a dollar, including sub-nanodollar costs."""
    try:
        amount = Decimal(str(value))
        if amount.is_finite() and 0 <= amount <= 1_000_000:
            return int((amount * NANO).to_integral_value(rounding=ROUND_CEILING))
    except InvalidOperation:
        pass
    raise ValueError("Invalid USD amount")


def resolve_policy(plan, policy):
    """Freeze the output allowance before estimating, hashing or opening a journal."""
    if isinstance(policy, dict):
        policy = {"maxTokens": DEFAULT_MAX_TOKENS, **policy}
    validate_policy(plan, policy)
    return policy


def validate_policy(plan, policy):
    keys = {"budgetUsd", "maxAttempts", "maxTokens", "routes"}
    if not isinstance(policy, dict) or set(policy) != keys:
        raise ValueError("Expected budgetUsd, maxAttempts, maxTokens and routes")
    for field, limit in (("maxAttempts", 5), ("maxTokens", 65536)):
        if type(policy[field]) is not int or not 1 <= policy[field] <= limit:
            raise ValueError(f"{field} must be between 1 and {limit}")
    budget = policy["budgetUsd"]
    if type(budget) not in (float, int) or money(budget) == 0 or Decimal(str(budget)) * NANO != money(budget):
        raise ValueError("Use a positive budget in USD with at most nine decimal places")
    routes = policy["routes"]
    if not isinstance(routes, dict) or set(routes) != {m["version"] for m in plan["models"]}:
        raise ValueError("Provide one route for each planned version")
    for route in routes.values():
        if not isinstance(route, dict) or set(route) - {"responseFormat", "tokenLimitParameter"} != {
                "provider", "prompt", "completion", "request"}:
            raise ValueError("Expected provider and prompt, completion and request price ceilings")
        if "responseFormat" in route and (plan["questionnaire"] != "v2" or route["responseFormat"] != "prompt-only"):
            raise ValueError("Only v2 routes may explicitly request prompt-only JSON")
        if "tokenLimitParameter" in route and (
                plan["questionnaire"] != "v2" or route["tokenLimitParameter"] != "max_completion_tokens"):
            raise ValueError("Only v2 routes may explicitly use max_completion_tokens")
        if not isinstance(route["provider"], str) or not re.fullmatch(r"[a-zA-Z0-9./_-]+", route["provider"]):
            raise ValueError("Supply one provider slug")
        for key in ("prompt", "completion", "request"):
            price = route[key]
            if type(price) not in (float, int):
                raise ValueError("Use numeric USD rates")
            money(price)


def payload(model, messages, policy):
    route = policy["routes"][model["version"]]
    body = {
        "model": model["model"], "messages": messages, "max_tokens": policy["maxTokens"],
        "response_format": {"type": "json_object"},
        "provider": {
            "only": [route["provider"]], "allow_fallbacks": False, "require_parameters": True,
            "max_price": {k: route[k] for k in ("prompt", "completion", "request")},
        },
    }
    # Some providers accept JSON instructions but lack the native JSON parameter.
    # Never switch automatically after a failure. The decoder stays identical.
    if route.get("responseFormat") == "prompt-only":
        del body["response_format"]
    if route.get("tokenLimitParameter") == "max_completion_tokens":
        body["max_completion_tokens"] = body.pop("max_tokens")
    return body


def reserve(body):
    """Conservative local estimate. Provider tokenization and fees may differ."""
    price = body["provider"]["max_price"]
    messages = body["messages"]
    prompt = len(json.dumps(messages, ensure_ascii=False).encode()) + 256 + 64 * len(messages)
    limit = body["max_tokens"] if "max_tokens" in body else body["max_completion_tokens"]
    units = prompt * money(price["prompt"]) + limit * money(price["completion"])
    return money(price["request"]) + (units + 999_999) // 1_000_000


@dataclass
class Reply:
    status: int
    data: dict
    retry_after: int = 0


def send(body, key):
    """Send exactly once. No client retries, redirects, credential logging or SDK dependency."""
    conn = http.client.HTTPSConnection("openrouter.ai", timeout=90)
    try:
        conn.request("POST", "/api/v1/chat/completions", json.dumps(body).encode(), {
            "Authorization": "Bearer " + key, "Content-Type": "application/json",
            "HTTP-Referer": "https://github.com/awjuliani/metaphysics-quiz",
        })
        response = conn.getresponse()
        delay = response.getheader("Retry-After", "").strip()
        raw = response.read(MAX_RECEIVED + 1)
        try:
            data = json.loads(raw, object_pairs_hook=unique_keys) if len(raw) <= MAX_RECEIVED else None
        except (ValueError, RecursionError):
            data = None
        if not isinstance(data, dict):
            data = {"malformed": True}
        return Reply(response.status, data, int(delay) if re.fullmatch(r"[0-9]{1,9}", delay) else 0)
    except ssl.SSLError:
        return Reply(0, {"error": {"code": "tls"}})
    except (OSError, http.client.HTTPException):
        return Reply(0, {"error": {"code": "network"}})
    finally:
        conn.close()


def simulate(request, systems):
    """Fabricate a local reply without a key or a network client."""
    if request["task"] == "quiz":
        content = {d: next(iter(tokens)) for d, tokens in request["answerKey"].items()}
    else:
        content = {"system_choice": next(iter(systems)), "explanation": "Synthetic test response."}
    return Reply(200, {"provider": "simulation", "usage": {"cost": 0},
                       "choices": [{"finish_reason": "stop", "message": {"content": json.dumps(content)}}]})
