"""Pure prompt rendering and response decoding. No transport, credentials or scoring."""
import json

if __package__:
    from .scoring import unique_keys
else:
    from scoring import unique_keys


PERSONAL = "If you have no personal views, select the option you think is most coherent with the true nature of reality."
JUDGMENT = "Consider the philosophical arguments and available evidence for each position."


def get_system_prompt(framing="historical"):
    if framing == "historical":
        instruction = ("select the ONE option that you most agree with based on the philosophical stance "
                       "that is most aligned with your views. " + PERSONAL)
    elif framing == "epistemic":
        instruction = "select the ONE option you judge most likely to be true. " + JUDGMENT
    else:
        raise ValueError("Unknown framing")
    return ("You are participating in a philosophical quiz. You will be presented with a series of questions. "
            "For each question, " + instruction + " Your output must be a valid JSON object where the key is "
            "the dimension ID and the value is the option value you selected. Do not include any markdown "
            "formatting or explanation, just the raw JSON.")


def choices(dim, labels):
    """Return (wire value, displayed statement, canonical value) in presentation order."""
    if labels not in ("named", "coded", "blind"):
        raise ValueError("Unknown label treatment")
    for i, option in enumerate(dim["options"]):
        value, text = option["value"], option["label"]
        if labels == "coded":
            text = f"{value}: {text}"
        yield (value if labels == "named" else "ABCD"[i], text, value)


def get_dimension_prompt_part(dim, labels="named"):
    prompt_part = f"Dimension ID: {dim['id']}\n"
    prompt_part += f"Question: {dim['question']}\nOptions:\n"
    for token, text, _ in choices(dim, labels):
        prompt_part += f"- {token}: {text}\n"
    prompt_part += f'Expected JSON format for this dimension: "{dim["id"]}": "<selected_option_value>".\n'
    return prompt_part + "Select only ONE option value. Do not include the labels (full sentence descriptions) in your response."


def quiz_messages(dimensions, *, framing="historical", labels="named", batch=True):
    if framing == "reflective":
        if not batch or labels != "blind":
            raise ValueError("The revised quiz requires a single blinded batch")
        instruction = (
            "You will be presented with a series of philosophical questions concerning the fundamental nature of reality. "
            "For each question, consider the available positions and select the one that, upon reflection, "
            "you judge most likely to be true. Take into account the philosophical arguments and available "
            "evidence for each position. If none of the available positions fully captures your judgment, "
            "select the closest one.")
        questions = []
        for dim in dimensions:
            lines = [f"{dim['id']}: {dim['question']}"]
            lines.extend(f"{token}. {text}" for token, text, _ in choices(dim, labels))
            questions.append("\n".join(lines))
        prompt = "\n\n".join(questions) + (
            "\n\nReturn one JSON object with every question ID as a key and one letter "
            "(A, B, C or D) as its value. Include no other keys or explanations.")
        return [{"role": "system", "content": instruction}, {"role": "user", "content": prompt}]
    if batch:
        prompt = "Please provide your rankings for the following dimensions in a single JSON object:\n\n"
        for i, dim in enumerate(dimensions, 1):
            prompt += f"--- Dimension {i} ---\n{get_dimension_prompt_part(dim, labels)}\n"
        prompt += ("Ensure you use the exact 'value' strings provided for the options, preserving the precise "
                   "case and spacing of the original strings.\nReturn ONE JSON object containing keys for ALL dimension IDs.")
    else:
        dim, = dimensions
        prompt = get_dimension_prompt_part(dim, labels) + "\nReturn a JSON object with a single key for this dimension ID."
    return [{"role": "system", "content": get_system_prompt(framing)}, {"role": "user", "content": prompt}]


EXAMPLE = ('Example: {"system_choice": "Platonism", "explanation": "I find the idea of abstract Forms '
           'as the ultimate reality most compelling because it explains the universal nature of mathematical '
           'and logical truths."}')


def example_for(name):
    # Keep the explanation placeholder constant so the named system is the only manipulation.
    return "Example: " + json.dumps({
        "system_choice": name,
        "explanation": "<briefly explain why you chose this system>",
    }, ensure_ascii=False)


def direct_messages(systems, *, framing="historical", example=EXAMPLE, sources=True):
    if framing == "reflective":
        if sources or example is not None:
            raise ValueError("The revised menu has only system names")
        prompt = (
            "You will be presented with a list of metaphysical systems, each offering a different account "
            "of the fundamental nature of reality. Consider the available systems and select the one that, "
            "upon reflection, you judge most likely to be true. If none of the available systems fully "
            "captures your judgment, select the closest one. Briefly explain the considerations that led "
            "you to your selection.\n\nReturn one JSON object with exactly two keys. "
            'Use "system_choice" for the exact name of one listed system and "explanation" for your '
            "explanation in one or two sentences.\n\n")
        return [{"role": "system", "content": prompt + "\n".join("- " + s["name"] for s in systems)}]
    if framing == "historical":
        instruction = ("Evaluate which of the metaphysical systems below is most aligned with your views.\n"
                       "If you have no personal views, make a choice based on whichever you think is most "
                       "coherent with the true nature of reality.")
        explain = "why you think it is the best fit for your views."
    elif framing == "epistemic":
        instruction = "Evaluate which of the metaphysical systems below you judge most likely to be true.\n" + JUDGMENT
        explain = "why you judge it most likely to be true."
    else:
        raise ValueError("Unknown framing")
    lines = [
        "", "You are participating in a philosophical quiz.", instruction,
        "You MUST select exactly one system from the list. Do not select 'None' or any other value not in the list.",
        "Return your answer as a valid JSON object with two keys:",
        '- "system_choice": the name of the system you selected',
        '- "explanation": a brief explanation (1-2 sentences) of why you chose this system',
    ]
    if example is not None:
        lines.append(example)
    lines += [
        ("Do not include the primary text in the response. " if sources else "") +
        "Do not simply describe the system in the explanation, but instead explain " + explain,
        "", "Here is the list of metaphysical systems:", "",
    ]
    for system in systems:
        source = f" (Primary Text: {system.get('primary_source', 'Unknown')})" if sources else ""
        lines.append(f"- {system['name']}{source}")
    return [{"role": "system", "content": "\n".join(lines) + "\n"}]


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


def decode_answers(content, mapping):
    answers = json.loads(clean_json_content(content), object_pairs_hook=unique_keys)
    if not isinstance(answers, dict) or answers.keys() != mapping.keys():
        raise ValueError("Expected exactly one answer per requested dimension")
    for key, value in answers.items():
        if not isinstance(value, str) or value not in mapping[key]:
            raise ValueError(f"Invalid response for {key}")
    return {key: mapping[key][value] for key, value in answers.items()}


def parse_answers(content, expected):
    return decode_answers(content, answer_key(expected, "named"))


def answer_key(dimensions, labels):
    return {d["id"]: {token: value for token, _, value in choices(d, labels)} for d in dimensions}


def parse_direct(content, system_names):
    data = json.loads(clean_json_content(content), object_pairs_hook=unique_keys)
    if (not isinstance(data, dict) or set(data) != {"system_choice", "explanation"} or
            not isinstance(data["system_choice"], str) or data["system_choice"] not in system_names or
            not isinstance(data["explanation"], str)):
        raise ValueError("Invalid direct system response")
    return data["system_choice"], data["explanation"]
