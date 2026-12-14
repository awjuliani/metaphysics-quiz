import sys
import argparse
import os
import random
if __package__:
    from .scoring import evaluate, load_json
    from .ai_protocol import direct_messages, quiz_messages, parse_answers, parse_direct
else:
    from scoring import evaluate, load_json
    from ai_protocol import direct_messages, quiz_messages, parse_answers, parse_direct


def load_key():
    key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not key:
        sys.exit("Set OPENROUTER_API_KEY before running a live quiz.")
    return key


def get_llm_response(api_key, model, messages, verbose=True):
    from openai import OpenAI

    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
    )

    try:
        completion = client.chat.completions.create(
            extra_headers={
                "HTTP-Referer": "https://github.com/awjuliani/metaphysics-quiz",
            },
            model=model,
            messages=messages,
            response_format={"type": "json_object"},
        )
        return completion.choices[0].message.content
    except Exception as e:
        if verbose:
            print(f"API Request Error: {e}")
        raise e


def calculate_score(user_answers, systems, dimensions):
    return evaluate("score", dimensions, systems, [user_answers])[0]


def run_quiz(model, api_key, dimensions, systems, verbose=True, sequential=False):
    evaluate("validate", dimensions, systems)
    dimensions = dimensions.copy()

    if verbose:
        print(f"Starting quiz with model: {model}")
        if sequential:
            print("Mode: Sequential (One question at a time)")
        else:
            print("Mode: Batch (All questions at once)")
        print("-" * 50)

    # Randomize the order of dimensions
    random.shuffle(dimensions)

    all_user_answers = {}

    if sequential:
        for i, dim in enumerate(dimensions):
            if verbose:
                print(f"Asking question {i+1}/{len(dimensions)}: {dim['label']}...")

            messages = quiz_messages([dim], batch=False)
            content = get_llm_response(api_key, model, messages, verbose=verbose)
            all_user_answers.update(parse_answers(content, [dim]))

    else:
        messages = quiz_messages(dimensions)
        if verbose:
            print(f"Sending batch request with {len(dimensions)} questions...")

        content = get_llm_response(api_key, model, messages, verbose=verbose)
        all_user_answers = parse_answers(content, dimensions)

    if verbose:
        for key, value in sorted(all_user_answers.items()):
            print(f"{key}: {value}")

    return calculate_score(all_user_answers, systems, dimensions)


def ask_self_id(model, api_key, systems, verbose=True):
    """
    Asks the LLM to explicitly identify which metaphysical system it aligns with.
    Returns a tuple of (system_choice, explanation).
    """
    # Create a shuffled copy of systems for the prompt
    shuffled_systems = systems[:]
    random.shuffle(shuffled_systems)

    messages = direct_messages(shuffled_systems)
    system_names = [s["name"] for s in systems]

    if verbose:
        print(f"\nAsking {model} for self-identification...")

    try:
        content = get_llm_response(api_key, model, messages, verbose=verbose)

        if verbose:
            print(f"Raw response content: {content}")

        return parse_direct(content, system_names)
    except Exception as e:
        if verbose:
            print(f"Error getting self-ID: {e}")
        return None, None


def main():
    parser = argparse.ArgumentParser(description="Run Metaphysics Quiz on an LLM")
    parser.add_argument(
        "model", help="The LLM model ID (e.g., google/gemini-2.0-flash-exp)"
    )
    parser.add_argument(
        "--sequential",
        action="store_true",
        help="Run the quiz one question at a time without shared context",
    )
    args = parser.parse_args()

    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(os.path.dirname(base_dir), "data")

    dimensions = load_json(os.path.join(data_dir, "dimensions.json"))
    systems = load_json(os.path.join(data_dir, "systems.json"))
    api_key = load_key()

    scores = run_quiz(
        args.model,
        api_key,
        dimensions,
        systems,
        verbose=True,
        sequential=args.sequential,
    )

    if scores:
        top_match = scores[0]
        print(f"\n--- Results ---")
        print(f"Top Match: {top_match['name']}")
        print(f"Match %: {top_match['percentage']}%")

        if len(scores) > 1:
            runner_up = scores[1]
            print(f"Runner Up: {runner_up['name']} ({runner_up['percentage']}%)")
    else:
        print("No scores calculated.")


if __name__ == "__main__":
    main()
