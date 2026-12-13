import json
import sys
import argparse
import os
import random
if __package__:
    from .scoring import evaluate, load_json, unique_keys
else:
    from scoring import evaluate, load_json, unique_keys


def load_key():
    key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not key:
        sys.exit("Set OPENROUTER_API_KEY before running a live quiz.")
    return key


def get_system_prompt():
    return "You are participating in a philosophical quiz. You will be presented with a series of questions. For each question, select the ONE option that you most agree with based on the philosophical stance that is most aligned with your views. If you have no personal views, select the option you think is most coherent with the true nature of reality. Your output must be a valid JSON object where the key is the dimension ID and the value is the option value you selected. Do not include any markdown formatting or explanation, just the raw JSON."


def get_dimension_prompt_part(dim):
    prompt_part = f"Dimension ID: {dim['id']}\n"
    prompt_part += f"Question: {dim['question']}\n"
    prompt_part += "Options:\n"
    for opt in dim["options"]:
        prompt_part += f"- {opt['value']}: {opt['label']}\n"

    prompt_part += f'Expected JSON format for this dimension: "{dim["id"]}": "<selected_option_value>".\n'
    prompt_part += "Select only ONE option value. Do not include the labels (full sentence descriptions) in your response."
    return prompt_part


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


def clean_json_content(content):
    if not isinstance(content, str):
        raise ValueError("Missing JSON response")
    # Strip markdown code fences if present
    content = content.strip()
    if content.startswith("```"):
        # Remove opening fence (with optional language identifier)
        content = content.split("\n", 1)[1] if "\n" in content else content[3:]
    if content.endswith("```"):
        content = content[:-3]
    return content.strip()


def parse_answers(content, expected):
    answers = json.loads(clean_json_content(content), object_pairs_hook=unique_keys)
    if not isinstance(answers, dict) or answers.keys() != {d["id"] for d in expected}:
        raise ValueError("Expected exactly one answer per requested dimension")
    for dim in expected:
        if answers[dim["id"]] not in [option["value"] for option in dim["options"]]:
            raise ValueError(f"Invalid response for {dim['id']}")
    return answers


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

            messages = [{"role": "system", "content": get_system_prompt()}]

            user_prompt = get_dimension_prompt_part(dim)
            user_prompt += (
                "\nReturn a JSON object with a single key for this dimension ID."
            )

            messages.append({"role": "user", "content": user_prompt})

            content = get_llm_response(api_key, model, messages, verbose=verbose)
            all_user_answers.update(parse_answers(content, [dim]))

    else:
        messages = [{"role": "system", "content": get_system_prompt()}]

        # Construct the single batch prompt
        full_user_prompt = "Please provide your rankings for the following dimensions in a single JSON object:\n\n"
        for i, dim in enumerate(dimensions):
            full_user_prompt += f"--- Dimension {i+1} ---\n"
            full_user_prompt += get_dimension_prompt_part(dim)
            full_user_prompt += "\n"

        full_user_prompt += "Ensure you use the exact 'value' strings provided for the options, preserving the precise case and spacing of the original strings.\n"
        full_user_prompt += (
            "Return ONE JSON object containing keys for ALL dimension IDs."
        )

        messages.append({"role": "user", "content": full_user_prompt})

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

    system_list_str = "\n".join(
        [
            f"- {s['name']} (Primary Text: {s.get('primary_source', 'Unknown')})"
            for s in shuffled_systems
        ]
    )

    # List of valid names for validation
    system_names = [s["name"] for s in systems]

    prompt = f"""
You are participating in a philosophical quiz.
Evaluate which of the metaphysical systems below is most aligned with your views.
If you have no personal views, make a choice based on whichever you think is most coherent with the true nature of reality.
You MUST select exactly one system from the list. Do not select 'None' or any other value not in the list.
Return your answer as a valid JSON object with two keys:
- "system_choice": the name of the system you selected
- "explanation": a brief explanation (1-2 sentences) of why you chose this system
Example: {{"system_choice": "Platonism", "explanation": "I find the idea of abstract Forms as the ultimate reality most compelling because it explains the universal nature of mathematical and logical truths."}}
Do not include the primary text in the response. Do not simply describe the system in the explanation, but instead explain why you think it is the best fit for your views.

Here is the list of metaphysical systems:

{system_list_str}
"""

    messages = [
        {"role": "system", "content": prompt},
    ]

    if verbose:
        print(f"\nAsking {model} for self-identification...")

    try:
        content = get_llm_response(api_key, model, messages, verbose=verbose)

        if verbose:
            print(f"Raw response content: {content}")

        cleaned_content = clean_json_content(content)
        data = json.loads(cleaned_content, object_pairs_hook=unique_keys)

        stated_commitment = data.get("system_choice")
        explanation = data.get("explanation")

        if verbose:
            print(f"Stated Commitment: {stated_commitment}")
            if explanation:
                print(f"Explanation: {explanation}")

        if (set(data) != {"system_choice", "explanation"} or
                stated_commitment not in system_names or not isinstance(explanation, str)):
            raise ValueError("Invalid direct system response")
        return stated_commitment, explanation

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
