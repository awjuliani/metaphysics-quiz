# Review and prepare AI results · v1.6C

Collection, editorial review and publication are separate steps. Everything here runs offline without a key. The [collector](ai-collection.md) keeps its journal under ignored `.ai-studies/`. The [static build](../../scripts/build.js) reads the frozen archive and files named in the [publication manifest](../../studies/published/manifest.json). It has no dependency on a local collection journal.

## Inspect an evaluation

After the [offline pilot simulation](ai-collection.md#try-it-without-a-key), run

```sh
npm run ai:review -- studies/pilot.json --policy studies/example-policy.json --simulate
```

For an actual evaluation use its original study file, policy and `--live` in place of `--simulate`. For **ai:review**, this flag selects the live journal for read-only access. The collector's separate **ai:collect** and **ai:resume** commands can incur charges with that flag.

The review checks the original plan and policy, then prints a private directory under `.ai-studies/reviews/<mode>/<study>/<reviewHash>/`. Two files live there.

- **review.json** includes the snapshot, any publication blockers and a scored summary per model and condition. Examine the step statuses and reported models, providers and fingerprints. Investigate route changes, uncertain outcomes, missingness and refusals before approval. The snapshot includes private details such as policy and unreviewed text.
- **decisions.json** lists the proposed model registry entries and each valid direct choice with its original explanation. The review digest binds the snapshot, analysis and initial decisions. Running the same review preserves existing decisions. If the results change, the new review has its own directory and the older decisions cannot be used.

Quiz analysis uses the shared v1 scorer. Inspect all nearest systems, exact distances, mean similarity, first-place ties and answer frequencies. Direct choices have their own denominator. In single-task experimental conditions the omitted task has no statistics. For unfinished work the counts are provisional. See [comparison rules](ai-methodology.md#pilot-and-decision-rule).

A simulation, an unfinished study or a study containing experiments stays private. For publication, collect a separate single-condition study using `revised` (default), `reference` or `randomized` and an empty experiments list. A repeat gets a new study ID. Never count a shared control twice.

## Review the model entries and quotes

1. Complete the blank metadata for a new model in **decisions.json**. Use a stable family ID, a short display label and a unique positive release order within the family. Use an ISO calendar date for `releasedOn` if known, otherwise leave it null. Existing model identities remain fixed. Check that the version, route and model agree with the journal.
2. For every quote key (`version/condition/replicate`), replace `pending` with `include` or `withhold` in its decision field. Preserve wording, order and system attribution. Include all suitable explanations, including minority selections. Withhold sensitive or unsuitable text without removing the vote. A withheld quote is absent from the public files.
3. When the entire study has been reviewed, set the top-level `approved` value to true. Keep the review files private. Re-run the same review command with `--prepare` and the path to the edited decisions file.

```sh
npm run ai:review -- "$STUDY" --policy "$POLICY" --live --prepare "$DECISIONS"
```

The three variables above are paths to the original study, policy and private decisions files. Preparation rereads the journal. It checks that every reviewed run's scores and all summary statistics survive conversion. A replicate's `evaluatedOn` is the UTC day its last step finished. Invalid or incomplete direct responses map to invalid. Refused, uncertain or exhausted direct requests map to missing. An incomplete quiz has null answers and contributes no score. The separate task can still count.

## Inspect and select a candidate

Preparation writes only under ignored `release-artifacts/ai-candidates/`. Inspect the study file, combined JSON and CSV and their SHA-256 digests. The public study contains normalized responses, reviewed explanations, presentation permutations, example system IDs, model metadata, protocol, configured route and generation limits. It excludes attempt logs, private prompts, costs, policy hashes and withheld quotes. The public CSV excludes free text. The [report contract](ai-report.md) describes the downloads.

For a release that explicitly selects the study, copy only `<study>.json` into `studies/published/` and append the printed study and SHA-256 entry to `manifest.json`. Keep earlier entries in order. Run `npm run ai:report` and compare the regenerated files against the candidate. Verify that each protocol-specific download contains only its own studies. Update the expected AI digests in [the packager](../../scripts/package-release.py) only after verifying the combined downloads. Run the tests, build and Pages checks, including the new model, a quote, comparison and family history. Follow the normal Git release process separately. No review command commits, deploys or publishes a study.

To withdraw a study from the next build, remove its manifest entry and study file, check the regenerated downloads and review their new digests. Earlier releases and Git history may still contain published text. Keep the private journal and editorial decisions for reproducibility.
