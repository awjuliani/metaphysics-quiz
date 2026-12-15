# Independent T5 supplement

Classify the assigned systems in one session, using Node 20+ from this local checkout. Produce one validated JSON response with **142 decisions across 44 systems**. The 38 returning systems receive two decisions each (76). The six new ones receive eleven each (66). Leave the prior round untouched. No editorials, new candidates, maps, scoring, commits or deployments.

## Start

Use your family ID, `codex` for OpenAI, `claude` for Anthropic or `gemini` for Google. Replace ID below. From the repository root run

```sh
cd docs/review-2026/taxonomy-2.0/classification-t5
node classify.js start ID
node classify.js input ID questions
node classify.js input ID systems
```

Read the entire output, in sections if needed. Write only `responses/ID.json` in this directory. Start preserves existing work. If your existing response already validates, report that and stop. Use only these instructions, the command outputs, your own supplement and independent philosophical sources. Avoid all other project files, prior answers, results, other reviewers and scoring. Do not look up the supplied descriptions verbatim.

## Assignment

- For each returning system answer **only goodness and harmony**. The template supplies your own family's earlier scope statement. Preserve it exactly. Do not infer an answer from a system's name. Where the scope limits a decision, explain the limitation in the reason.
- For each new system answer **all eleven** questions. These are Aristotelianism, Jainism, Neo-Confucianism, Avicennism, Dvaita Vedanta and Heracliteanism. First supply a short `reading` naming the version of the account you use consistently throughout. Separate textual claims from interpretation. If the surviving evidence cannot settle a question, record that explicitly.
- Work in the supplied order. Use each question's exact definitions, context and boundary. Examples illustrate possible readings. Goodness asks about the good at the level of the world as a whole. Harmony asks whether accord or opposition is fundamental. An ordered arrangement can be neutral. A fundamental opposition need not be evil. Decide each independently.
- For every assigned cell give the closest defensible `pick` using the exact label, a `status`, one concise sentence in `why` and an array of local source keys in `refs`. Name serious rival answers and explain the deciding issue. Both requires both commitments on a single reading. Neither requires support for that specific position. Never use either for uncertainty. Do not optimize for balanced counts or unique profiles.

| Status | Pick | Meaning |
|---|---|---|
| fit | exact label | No material distortion |
| partial | exact label | Best fit with a stated qualification |
| disputed | null | Equally defensible readings, name both |
| gap | null | A known view fits none of the choices, explain it |
| reject | null | The view rejects the premise beyond the stated Neither |
| unknown | null | Evidence or scope insufficient, identify what is missing |

Use literal JSON null for abstentions. Preserve IDs, protocol, digest, reviewer and all template keys. Set `model` to your model label or `unknown`, `date` to today's YYYY-MM-DD, `exposure` to prior knowledge of project judgments beyond the supplied scope or `none`, and `limitations` to research constraints or an empty string. Explain if you checked no passages.

Check primary or scholarly evidence where available, especially for uncertain calls. Under each system's `sources` use local keys like `s1`, each with exactly four fields. Give `work` (author and title), `locator` (passage or section), `url` (direct HTTP or HTTPS URL or null), and `access` (`checked` for a passage actually opened and read this session, `lead` for memory, search summaries or unverified citations). Only leads may have a null locator. Use empty sources and refs when necessary. Never invent evidence. Finish provisionally if research tools are unavailable.

## Finish

Run `node classify.js check ID`. Correct errors and confirm 142 judgments, including abstentions. Report the response path, placements, abstentions and material evidence limitations. Leave all other files alone.
