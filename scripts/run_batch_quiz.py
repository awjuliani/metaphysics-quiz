import argparse
import json
import os
import sys
from collections import Counter
if __package__:
    from . import quiz_llm
    from .scoring import evaluate, load_json
else:
    import quiz_llm
    from scoring import evaluate, load_json


def load_models(filename):
    try:
        with open(filename, "r") as f:
            return [line.strip() for line in f if line.strip()]
    except FileNotFoundError:
        print(f"Error: {filename} not found.")
        sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description="Run Batch Metaphysics Quiz")
    parser.add_argument(
        "--models", default="models.txt", help="File containing list of models"
    )
    parser.add_argument(
        "--model", default=None, help="Run a single model (bypasses models file)"
    )
    parser.add_argument("--n", type=int, default=20, help="Number of runs per model")
    parser.add_argument(
        "--output", default="new_batch_results.json", help="Output JSON file"
    )
    parser.add_argument(
        "--append",
        action="store_true",
        help="Append results to existing output file instead of overwriting",
    )
    parser.add_argument(
        "--sequential",
        action="store_true",
        help="Run the quiz one question at a time without shared context",
    )
    args = parser.parse_args()

    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(os.path.dirname(base_dir), "data")

    output_path = os.path.realpath(os.path.join(data_dir, args.output))
    frozen = ("batch_results.json", "systems.json", "dimensions.json", "systems_map.json")
    if os.path.exists(output_path) and any(
        os.path.samefile(output_path, os.path.join(data_dir, name)) for name in frozen
    ):
        parser.error("Choose a new output file to preserve the published data")

    # Load shared resources
    dimensions = load_json(os.path.join(data_dir, "dimensions.json"))
    systems = load_json(os.path.join(data_dir, "systems.json"))
    evaluate("validate", dimensions, systems)
    api_key = quiz_llm.load_key()

    if args.model:
        models = [args.model]
    else:
        models = load_models(os.path.join(base_dir, args.models))

    results = []

    print(f"Starting batch execution: {len(models)} models, {args.n} runs each.")

    for model_idx, model in enumerate(models):
        print(f"\n[{model_idx+1}/{len(models)}] Testing model: {model}")

        # Dictionary to store total percentage score for each system
        system_scores = {}
        # Dictionary to store per-run scores for each system (for std dev calculation)
        per_system_runs = {}
        # List to store details of each run
        run_details = []

        successful_runs = 0

        # List to store stated commitments and explanations for each run
        stated_commitments = []
        stated_explanations = []

        for run in range(args.n):
            print(f"  Run {run+1}/{args.n}...", end="", flush=True)

            # Ask for self-identification for this run
            run_commitment, run_explanation = quiz_llm.ask_self_id(
                model, api_key, systems, verbose=False
            )
            if run_commitment:
                stated_commitments.append(run_commitment)
            if run_explanation:
                stated_explanations.append(run_explanation)

            try:
                # Run quiz silently (verbose=False)
                scores = quiz_llm.run_quiz(
                    model,
                    api_key,
                    dimensions,
                    systems,
                    verbose=False,
                    sequential=args.sequential,
                )

                if scores:
                    successful_runs += 1
                    top_match = scores[0]
                    print(
                        f" Done. Top match: {top_match['name']} ({top_match['percentage']}%), Stated commitment: {run_commitment}"
                    )

                    # Store run detail
                    run_details.append(
                        {
                            "run": run + 1,
                            "stated_commitment": run_commitment,
                            "stated_explanation": run_explanation,
                            "top_match": top_match["name"],
                            "percentage": top_match["percentage"],
                        }
                    )

                    # Aggregate scores and store per-run scores
                    for score_item in scores:
                        name = score_item["name"]
                        percentage = score_item["percentage"]
                        system_scores[name] = system_scores.get(name, 0) + percentage
                        if name not in per_system_runs:
                            per_system_runs[name] = []
                        per_system_runs[name].append(percentage)

                else:
                    print(" Failed (No scores).")

            except Exception as e:
                print(f" Error: {e}")

        # Preserve direct picks even when every indirect quiz failed.
        ordered = sorted(system_scores, key=system_scores.get, reverse=True)
        commitments = Counter(stated_commitments)
        results.append({
            "model": model,
            "runs": successful_runs,
            "attempts": args.n,
            "valid_direct_picks": len(stated_commitments),
            "failed_quizzes": args.n - successful_runs,
            "stated_commitment": commitments.most_common(1)[0][0] if commitments else None,
            "stated_commitment_distribution": dict(commitments),
            "stated_explanations": stated_explanations,
            "top_match": ordered[0] if ordered else None,
            "runner_up": ordered[1] if len(ordered) > 1 else None,
            "worst_match": ordered[-1] if ordered else None,
            "match_scores": system_scores,
            "per_system_runs": per_system_runs,
            "run_details": run_details,
        })

    if args.append and os.path.exists(output_path):
        with open(output_path, "r") as f:
            existing_results = json.load(f)
        existing_results.extend(results)
        results = existing_results

    with open(output_path, "w") as f:
        json.dump(results, f, indent=2)

    print(f"\nBatch execution complete. Results saved to {output_path}")


if __name__ == "__main__":
    main()
