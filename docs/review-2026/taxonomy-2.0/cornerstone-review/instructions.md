# Independent cornerstone review

Complete all 44 systems in one session. Return one validated JSON file for your model family. This is a short editorial exercise using a fixed catalogue.

**Which three existing answers would most change the identity of this particular system if it gave them up?**

## Limits

Use only this file, the supplied command output and your own response. Apply your existing understanding to the readings in the packet. Do not browse the web, open the named books, collect citations, consult other models, inspect other project files or search previous conversations. The reading title only identifies the interpretation. No research is needed.

Accept all classifications and definitions as given. Do not rewrite, rescore, propose corrections or review the taxonomy. Work independently, one system at a time. Make one pass. If a choice remains unclear, record the uncertainty and continue. Afterward, fix only completeness or formatting errors. Never edit another response, commit or publish anything.

## Begin

Use Node 20 or later. No installation of packages is needed. Work in the directory containing this file. Use the same ID throughout, replacing ID with the lowercase family name below.

| Reviewer | ID |
| --- | --- |
| OpenAI / Codex | `codex` |
| Anthropic / Claude | `claude` |
| Google / Gemini | `gemini` |

```sh
node review.js start ID
node review.js read ID 1 4
```

The first command creates only `responses/ID.json` and preserves any existing file. If it already exists, check it first. Stop if valid, otherwise complete your own unfinished entries. The second command shows the first four systems in your assigned order. Continue through 44 using inclusive ranges 5–8, 9–12 and so on, ending with 41–44. These are short reading windows to avoid truncated terminal output. Complete the whole review without pausing for feedback. You can request a single entry with `node review.js read ID 7 7`.

Each entry gives the system ID, name, description, recommended reading and all eleven fixed answers with their questions and explanations. The order varies by reviewer. It conveys no preference. For an ambiguous term, run `node review.js glossary ID` to see the quiz help and full answer definitions.

## Decide

1. Read the description and all eleven answers. Use the specific thinker or tradition described here. A familiar label may cover other traditions.
2. Imagine giving up each commitment while holding the rest of the profile as steady as possible. Which losses most undermine the central account of reality? Favor a claim the system depends on over a consequence it happens to accept. Consider what the actual answer commits the system to, including both parts of a compound answer.
3. Select three different dimensions in descending order of importance. Judge each system on its own merits. Repetition across systems is fine. There are no quotas, required distributions or uniqueness targets. Do not count how often you have used an answer.
4. If two candidates are close, use your best judgment. A borderline third choice is useful information. Do not start a separate investigation.

## Record

Keep the template keys, system IDs, reviewer, protocol and digest intact. Set `model` to your model label or `unknown`. Set `exposure` to `none` or briefly disclose any prior knowledge of proposed cornerstone choices or experiments already in your context. Do not seek them out.

For every system fill in the following fields.

| Field | What to enter |
| --- | --- |
| `ranked` | Exactly three entries, strongest first. In each, copy the dimension ID printed in brackets into `dimension`. The fixed profile supplies the answer automatically. In `why`, give one plain sentence of at most 25 words explaining what depends on this commitment. Avoid repeating the label. |
| `centralCount` | Integer from 0 to 3. How many of your three ranked choices genuinely qualify as central? Put those first. Fill any remaining places with the closest available approximations. |
| `fourth` | A different dimension ID only if it nearly displaced third place. Otherwise leave JSON `null`. It is a runner-up and receives no vote. |
| `concern` | If fewer than three qualify, briefly explain what makes the remaining choices weak. Use at most 25 words. Otherwise leave JSON `null`. |

Do not manufacture a concern just because ranking is difficult. Three genuinely central choices and a close fourth are compatible.

## Finish

```sh
node review.js check ID
```

Correct any validation errors in your file. A successful check confirms 44 systems and 132 ranked selections. Return the path to your single `responses/ID.json` file, the validation result and the number of systems with fewer than three central choices. If working in an extracted copy, make that JSON available to the user. No separate essay, source list or additional files.
