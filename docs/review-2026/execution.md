# Execution plan for the 2027 roadmap

[Project review](README.md) · [Phase 1 backlog](phase-1.md) · [Editorial review](taxonomy.md) · [Historical data](inferred-model-runs.csv)

The review explains the evidence. This plan records the order of work, dependencies, decisions and release checks. The proposed dates are planning windows. Each phase can finish independently and leave a usable site. No deployment, recurring job, participant outreach or model spending has been initiated.

## Current sequence · 14 December 2026

1. **1.8** restores one growing leaderboard before catalogue edits. [1.8A](leaderboard-1.8.md) defines counting, participation, data retention and the research plan. [1.8B](../../leaderboard/README.md) implements the service and a local default-on participation preview. [1.8C](leaderboard-1.8.md#what-a-visitor-sees) adds the responsive leaderboard and community figures on results. [1.8D](../../leaderboard/README.md#local-release-rehearsal) covers local shutdown, backup and rollback checks. The [hosted service](../../leaderboard/README.md#hosted-service) was provisioned with submissions paused. Publishing Pages and enabling writes are separate steps.
2. **1.9** begins with [three independent catalogue reviews](catalogue-1.9/README.md) of the 40 systems against the existing eight questions and scorer. Distinguish correctable placements from gaps in the taxonomy. Preserve the 1.8 series, measure the effects of corrections and assign changed profiles a new catalogue version.
3. **2.x** reconsiders question meanings, tetralemma geometry and scoring before expanding the catalogue. Use the editorial and reader pilots below. A historical estimate is optional and does not gate this work.

## Original planning windows

| Phase | Window | Deliverable and exit test |
|---|---|---|
| 1A | First two weeks | [Items 01–10](phase-1.md#release-a--correct-results-and-protect-the-existing-site). Show accurate joint results even when stats are unavailable. Pass all frozen distance checks and the keyboard flow. Verify a safe leaderboard transition before changing production. |
| 1B–C | Q1 | [Items 11–21](phase-1.md#release-b--make-results-useful-beyond-the-quiz). Start with catalogue links and search, tied comparisons and correction drafts in v1.2.0 (11, 12, 14). Defer answer editing (13). Map, archive and tooling improvements can follow independently. A read-only historical leaderboard is a valid stopping point. |
| 2 | Q2 | Review contested classifications and pilot revised questions in a separate draft. Produce a decision record for each change and a comparison with v1. Leave the published v1 available. |
| 3 | Q3 | Publish a reviewed second edition alongside v1 if the evidence supports it. Run a bounded model pilot against a frozen questionnaire. Neither depends on enabling live stats. |
| 4 | Q4 | Review the model comparison and reader feedback, reproduce the release from a fresh checkout and decide the maintenance cadence. |

### Responsibilities and decisions

The implementer owns tests, versioning, migration tooling, accessibility fixes and reproducible study reports. The project editor resolves philosophical interpretations, chooses contributors and approves public wording. The site operator verifies production access, backups and rules, chooses whether to maintain a submission service, and controls rollout and inference spending. One maintainer may play several roles. Record the actual decision, date and responsible person in the release notes.

| Decision point | Recommended default if unresolved |
|---|---|
| Before changing production counters | Prepare the historical mode locally. Keep current production untouched until the deployment and snapshot can be checked. Keep source series separate and label the public totals as specified in [1.8A](leaderboard-1.8.md). |
| Before changing a question or profile | Retain v1. Put the proposed change in the editorial draft with citations, alternatives and a measurable impact report. |
| Before publishing a second edition | Preserve v1 URLs and datasets. Publish only reviewed changes. Keep unresolved proposals searchable in editorial notes. |
| Before paid runs or recurring jobs | Use recorded or mock responses. Set a model list, operator, budget and stop conditions before running a pilot. Decide cadence after evaluating cost and usefulness. |
| Before inviting participants or publishing feedback | Define which information is needed, how consent works, retention, who can access it and how to withdraw. Keep personal responses out of public artifacts. |

## Common release contract

Keep stable IDs distinct from display names. Record a manifest for each published release containing the source revision, file hashes, questionnaire version and language, catalogue version, scoring version, tie policy, presentation version, stats series, map metadata and applicable model protocol IDs. A study also pins prompt text, option ordering policy and model list. The first manifest can reference immutable v1 files through [the review baseline](v1-baseline.json).

- A new display or tie policy keeps the underlying v1 distances. A new counting policy starts a separate stats series. A changed option meaning or distance matrix requires explicit versioning and a fresh compatibility assessment.
- Keep the dated raw model batches, inferred normalized profiles, rescored results and newly collected responses separate. Every derived file identifies its inputs and generator. A later score computed from an old response is always labeled a rescore.
- Save a release report with test results, changes to leading sets, map diagnostics, known limitations and the last safe build. Verify links and data from a clean checkout, then inspect a staged copy with production writes disabled. After rollout check the same public flows. Revert the static release or disable the failing optional feature if a critical check fails. Preserve raw records and version boundaries.

## AI quiz continuity across v1.5 and v1.6

**1.5A decision.** Prioritize continuity with earlier model evaluations. Preserve the historical prompt style for the reference condition. Document and test changes before combining results. The [offline report and reference protocol](ai-report.md) describe the data contract and what remains unknown.

Design the common run record and scoring tests before building the v1.5 results view. The archive importer and the v1.6 collection tool should both feed one offline scorer and one public report format. A new collection tool alone should never require a new results page.

- **Run record.** Give each study, condition, model and replicate a stable identity. Keep request attempts separate so a retry cannot add a second result. Record the questionnaire, catalogue shown, scoring version, collection protocol, model revision and option order when known. Preserve the eight normalized answers, their origin (recorded or reconstructed), the independent direct pick and its validity. Leave missing historical settings unknown.
- **Common comparison.** Score all compatible eight-answer profiles against the same frozen 40-system v1 catalogue using the same distance and tie rules. Compare exact scores before rounding. Keep original 34- and 40-system outcomes available alongside explicitly labeled rescores. Never count a rescore as a new run. A direct pick from 34 choices cannot be rescored into a pick from 40.
- **Collection changes.** Keep one reference protocol for future runs. Record changes to prompts, option ordering, sampling and available choices. If the protocol must change, run a small overlap study on the same model revisions under both conditions before combining results. Until comparability is supported, show the conditions separately. Common scoring makes distances comparable but cannot remove differences in how answers were elicited.
- **Acceptance test.** During v1.5, pass the same answers through a reconstructed archive fixture and a simulated v1.6 run. Require identical per-system distances, all tied leaders and summary contributions under the common scorer, while preserving distinct provenance. Reconcile all 160 archived runs, 155 valid direct picks, 43 original ties and 13 changed leader sets. In v1.6, run the same tests against the collector's dry-run output before any paid collection.

### Model family history in v1.5.0

Make **History** available from the AI results overview and individual model profiles. Start with Claude Opus 4.5 and 4.6. A reader should be able to follow a single answer or system across all evaluated versions, then select any two versions for the existing side-by-side comparison.

- **1.5A · Data.** Maintain an explicit family ID, version ID, display label and release order in the model catalogue. Keep release date, evaluation date and archive date separate. Use version order when dates are unknown. Preserve repeated evaluations of the same version as separate studies. Carry these identifiers through reports and downloads so the v1.6 collector can add versions without changing the interface.
- **1.5B · Design.** Show versions in order, with a compact summary of what changed and what stayed consistent. Let readers follow an answer's frequency across versions and inspect all four choices for each dimension. Show counts and valid denominators alongside percentages. Provide a readable phone layout and keyboard access. Link to comparisons from the timeline, and show a single profile when only one version exists.
- **1.5C · Analysis.** Reuse the common report to track any system's mean similarity and frequency of appearing among the nearest systems, including ties. Keep direct selections separate. Mark breaks in question wording, available systems or collection method at the affected versions. Show observations across those breaks separately, without drawing a continuous trend or attributing differences to the model alone.
- **1.5D · Verification.** Check the reconstructed Opus results. Panentheism occurs in 20 of 20 runs for 4.5 and 11 of 20 for 4.6. Both versions chose Process Philosophy directly in 20 of 20 requests, from different menus. Use a simulated third version to verify ordering, missing dates, a repeat evaluation and comparison of nonconsecutive versions. Keep simulated records out of the public report.

## Phase 2 · Editorial and reader pilot

1. **Start small.** Pilot Manifestation, Divinity and Teleology. Review the first-pass systems in [the editorial queue](taxonomy.md#first-editorial-pass), starting with Madhyamaka, Classical Theism and Transcendental Idealism. Keep the other five axes under review. Use separate draft files so exploratory edits cannot change public scores.
2. **Capture a decision for each affected cell.** Use the example at the [end of the taxonomy review](taxonomy.md#how-to-edit-one-placement). Record system, scope, dimension, old assignment, candidate, primary passage, specialist reference, interpretation, alternative, unresolved gap, reviewers and date. Have two readers independently classify overlapping cases and report where disagreements concentrate. A missing adequate option remains an explicit gap.
3. **Check interpretation before scaling.** Invite 6–10 volunteers with varied backgrounds for an initial qualitative pilot. Alternate which wording they see first. Ask them to paraphrase the choice, describe their nearest missing alternative, interpret a tie and explain a 75% result. Record de-identified themes and revision decisions. Revisit wording when participants infer a different philosophical claim in expanded mode. This pilot cannot establish population validity.
4. **Report the consequences of each change separately.** Hold questions fixed while changing the catalogue, then hold the catalogue fixed while varying the metric. Where codes retain their meanings, compare nearest sets, ties, coverage, pairwise distances and archived normalized model responses. For a changed meaning, mark the old answer incompatible and collect a fresh response. Avoid attributing a combined change to any single edit.
5. **Exit decision.** For each proposed revision publish the evidence, disposition and outstanding objections. Move forward only with reviewed wording, an explicit rule for uncertainty and gaps, and a tested scoring rule. Unresolved edits can remain in draft without delaying v1 maintenance.

## Phase 3 · Second edition and model pilot

**Catalogue and site.** Start with the [four candidate additions](taxonomy.md#first-additions). Add a scoped landing page and sources before scoring each one. Mark which families, named readings and contemporary proposals participate in matching. Test collisions, ambiguous aliases, changed nearest sets, ties and projection quality. Give v1 a permanent address, preserve earlier inbound links and clearly label the active edition on results, comparisons, models and stats. Roll back by restoring the prior default edition while preserving both archives.

**Model study.** The runner and dry run from item 20 can be completed during v1. Freeze the protocol before collecting data. Keep the historical prompt style and fixed option order in the reference condition. Test any changes such as balanced option positions in a separate condition. Archive the available historical prompt templates and record unknown settings as unknown. Keep the direct pick independent and log the exact presentation. If v2 is delayed, pilot on v1 and give that study its own release ID.

| Pilot specification | Starting proposal |
|---|---|
| Size | Two selected models, 20 replicates per model, one direct and one batch quiz request each. 80 baseline requests per such condition before retries. Eight independent questions plus one direct pick would require 360 instead. |
| Budget | Dry-run the request count first. Estimate token bounds and prices for the selected routes before execution. Set per-study spending and retry limits. Stop if the next request cannot fit or the price cannot be established. |
| Run record | Study, condition, replicate, attempt, timestamps, provider, model/version when known, prompts, permutations, settings, status, normalized answers, direct choice, usage, cost and input hashes. Keep raw output private where retention is permitted. |
| Verification | Rebuild summaries offline. Reconcile attempts, failures, direct picks and scored quizzes independently. Check exact means, tie-inclusive first places, fractional credits and answer distributions. Inspect order effects before combining conditions. |
| Publication | Review sanitized data, denominators, limitations and cost. Keep study results separate by release and condition. Report what the model selected in a particular protocol. Avoid inferring personal beliefs. |

## Phase 4 · Maintenance

Repeat the reader check after revisions. For a larger study, agree in advance on retest interval, order comparisons and the criterion for revising an item. Compare only compatible model releases and identify provider or protocol changes. Document the observed cost per valid run, missingness and whether a new comparison taught readers something. Keep refreshes manual unless a repeatable study warrants scheduling.

For a recurring run, specify the maintainer, dates, model eligibility, spending limit and conditions for stopping. Generate a reviewable change with a validation report. Never publish unreviewed outputs automatically. At year end verify that a fresh checkout can regenerate all public derived data from archived inputs without live credentials. Refresh dependency pins, review outstanding editorial issues and record the next maintenance decision.
