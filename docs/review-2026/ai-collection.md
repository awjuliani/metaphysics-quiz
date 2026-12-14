# AI collection and recovery · v1.6B

The [study planner](ai-methodology.md) defines the questionnaire, conditions and schedule. The [collector](../../scripts/collect_study.py) executes that schedule with a separate, frozen policy for routing, output size, retries and spending. It uses Python 3.9+ with SQLite and Node 20+. No model SDK is required. The study pipeline replaces the two original runners.

## Try it without a key

Run from the repository root. The [pilot](../../studies/pilot.json) uses a fictional model. The [example policy](../../studies/example-policy.json) contains fictional prices. All four commands below are offline.

```sh
npm run ai:collect -- studies/pilot.json --policy studies/example-policy.json
npm run ai:collect -- studies/pilot.json --policy studies/example-policy.json --simulate
npm run ai:status -- studies/pilot.json --policy studies/example-policy.json --simulate
npm run ai:resume -- studies/pilot.json --policy studies/example-policy.json --simulate
```

The default is a dry run. It checks the plan, the routes and the budget, prints an estimate and creates no journal. Simulation runs the same scheduler and persistence code with fabricated answers and zero reported cost. Each study starts once per mode. Repeating the last command on a complete simulation sends nothing. Change the study ID to start another simulation.

For a private, machine-readable snapshot, run the following after collection has stopped.

```sh
npm run --silent ai:status -- studies/pilot.json --policy studies/example-policy.json --simulate --json
```

The snapshot includes one entry per planned version, condition and replicate, including unfinished ones. It distinguishes valid tasks, omitted tasks, missing outcomes and pending attempts. Each quiz requires eight valid answers. Read the step statuses before interpreting null values. The direct choice includes its verbatim explanation for private review. Keep these files out of the public build. Continue with [offline scoring, quote review and candidate preparation](ai-publication.md).

## Prepare a real evaluation

1. Decide the study and spending limit before collection. Use a new ID, the intended model versions and a matched schedule. Use the exact routable model identifier. A non-null requested revision must equal that identifier. Keep it null for aliases whose underlying revisions are unknown. Check returned model IDs, providers and fingerprints before comparing results. A routing label does not establish an immutable model revision.
2. Copy the example policy and provide a route for every version, keyed by version ID. Use one provider slug per model, current price ceilings and an explicit total budget. The request uses [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection) with a single allowed provider, fallbacks disabled and parameter support required. These execution settings refine the planner's routing defaults. Record both hashes when reviewing a study.
3. Run the dry run with the real files. Check the models, seed, prompts, rates, total requests, cost estimate and plan and policy hashes. Sampling settings remain provider defaults. Keep studies with different routes and settings separate.
4. Use an environment-provided `OPENROUTER_API_KEY` only for an approved live study. Keep the key out of configuration files, Git and command arguments. Prefer a dedicated provider-side credit limit. The collector rejects the example model IDs for live runs.

After approval, use `npm run ai:collect -- <study-file> --policy <policy-file> --live` to begin. It can incur charges. Use `ai:status` with those same options to inspect the live journal offline without a key. Use `ai:resume` with those options to continue an interrupted live run. With `--max-steps 2`, the collector pauses after two newly finalized steps. Resume the same study to retain those responses in the sample. Live progress goes to standard error after each finalized step. Only one collector may use a journal at a time.

### Spending controls

| Policy field | Meaning |
|---|---|
| `budgetUsd` | Positive total local allowance in USD across all models and retries, up to nine decimal places |
| `maxAttempts` | 1–5 attempts per step including the first one |
| `maxTokens` | Requested output limit per call, 1–65,536. Defaults to 8,192. |
| `prompt`, `completion` | Maximum USD per million input and output tokens |
| `request` | Maximum flat USD charge per request |

For new studies, start with 8,192 tokens to leave room for reasoning and the final JSON answer. The dry run prints the effective limit. The collector records it in the policy before hashing and stores it with the journal. Use the original explicit limit for earlier studies, including 1,024 for simulations made with the old example policy. Changing a limit requires a separate study ID.

The collector reserves funds before each send. It estimates input tokens using serialized UTF-8 bytes plus 256 and 64 per message, includes the full output allowance, and adds the per-request rate. The preview uses simulated prior turns for conversations. Actual requests use the real validated history. Local accounting rounds charges up to billionths of a dollar.

A length cutoff leaves a response incomplete. A provider can also return valid JSON while reporting more completion tokens than requested. If its charge exceeds the reserve, collection stops for review even when the response was valid. Raising the requested token limit increases the reserve while leaving the study budget and per-token price ceilings in force.

On a reply with [reported usage](https://openrouter.ai/docs/cookbook/administration/usage-accounting), the actual cost replaces the reserve. Unknown charges on failures or interrupted calls retain the full reserve. Stop before a send that would exceed the allowance. A successful reply with no usable charge, or a charge above its reserve, stops further execution for that study. Review the provider's records before planning another study. The local estimate cannot guarantee the final provider invoice. Tokenization, fees and a charge already incurred can differ from the estimate.

### Recovery

- Each attempt is committed before sending and updated after the response. A restart validates the complete plan and policy, skips finished steps and respects persisted retries. New attempts reuse the rendered request. Only validated prior replies from the same conversation are replayed.
- A `pending` attempt may already have been billed. Check provider activity first. To mark it `uncertain`, retain the reserve and continue without reissuing it, add `--skip-uncertain` to the resume command. The remote service cannot guarantee exactly-once execution after a network interruption.
- Connection errors and HTTP 408, 429, 500, 502, 503 and 504 receive bounded exponential backoff. After HTTP 429, retries wait at least 5, 10, 20 and 40 seconds for successive attempts. Numeric [Retry-After](https://openrouter.ai/docs/api_reference/errors-and-debugging) delays longer than 60 seconds pause for a later resume. Transport retries can incur charges. An exhausted step stays missing. Other HTTP errors halt collection for review. Resume after fixing the account issue within the attempt limit.
- Explicit refusal signals, incomplete generations and invalid responses are terminal outcomes. A plain-text response outside the JSON contract is invalid. Inspect it privately before drawing conclusions. A failed conversation turn blocks dependent turns. An independent quiz or direct choice survives failure of its counterpart.
- A budget stop or an incompatible plan or policy cannot be bypassed by resuming with different settings. Keep the partial study. Design a new study with a new ID if needed. Never merge a repeat silently.

### Private records

The ignored `.ai-studies/simulation/` and `.ai-studies/live/` directories keep separate SQLite files. Back them up privately with the collector stopped. The study manifest stores the complete plan and execution policy. Attempt rows include the stable request ID, attempt number, UTC timestamps, rendered payload and hash, status, response content, normalized result, usage, reserved cost and available routing metadata. Credentials, HTTP headers, hidden reasoning fields and raw provider errors are excluded. The files contain model output and are unencrypted. The static builder reads none of them.

## Migrating from the original runners

The [old single-model](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/scripts/quiz_llm.py) and [batch](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/scripts/run_batch_quiz.py) scripts are archived in Git. Keep their historical results separate. The planner, collector and reviewer now cover both workflows without the OpenAI SDK.

| Earlier use | Current approach |
|---|---|
| One model or a text file of model names | Add one or more entries to the study's `models` list, with a route per version in the policy. Give each new study a unique ID. |
| Run count | Set `replicates`. The revised and counterbalanced conditions require a multiple of four. The historical `reference` condition also permits one replicate when no balanced experiment is selected. |
| Batch questionnaire and direct selection | Use `revised` for new comparisons, or `reference` to study the historical template. The direct task is independent and retains its own valid count. Decoding requires an exact listed name and a nonempty explanation. |
| `--sequential` | The `batching` experiment adds eight independent single-question requests per replicate alongside the randomized control. The `context` experiment additionally compares independent requests with a continuing conversation. These are private experiments with different schedules and costs from the old standalone flag. |
| Output file | Use the private journal, `ai:status --json` and `ai:review`. Only reviewed studies explicitly selected in the publication manifest enter public downloads. |

Use `npm run ai:plan -- studies/methods.json` to inspect the experimental schedule offline. Check the planned request count and policy before authorizing a paid run. The [historical prompt reference](ai-methodology.md) and the code that reconstructs the original scores are independent of the retired runners.
