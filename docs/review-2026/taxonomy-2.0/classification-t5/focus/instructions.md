# Independent T5 review of two systems

Classify both supplied systems on all eleven T5 questions. Return one validated response with 22 decisions. Complete this in one session. Leave the site and all other rounds unchanged.

Use Node 20+ from this checkout. Replace ID with your family ID — `codex` for OpenAI, `claude` for Anthropic or `gemini` for Google.

```sh
cd docs/review-2026/taxonomy-2.0/classification-t5/focus
node classify.js start ID
node classify.js input ID systems
node classify.js input ID questions
```

Read all the output, in sections if needed. Use only this file, those input views, independent primary or scholarly sources and your own `responses/ID.json` in this directory. Write only that response. Start preserves existing work. If it already passes the final check, report completion and stop. Do not consult previous votes or discussions, other project files, scoring, maps or other responses. Do not commit or publish anything.

## Reading and decisions

- Work in the supplied order. Use the displayed name, description and scope to identify the view. The ID is a permanent record key. Give each system a short `reading` describing a single coherent interpretation. Apply the same interpretation throughout.
- Examine the primary text for each account where possible. Cite question and article numbers for Aquinas and section numbers for the Poimandres. Distinguish explicit claims from inferences. Where parts of the account appear to point in different directions, weigh both and state which commitment is fundamental. Explain any textual limits.
- Judge each system on its own merits. Use the exact meaning and context of each option. Examples illustrate possible readings. Do not aim for any particular distribution of answers, similarities or differences.
- For each assigned dimension, supply `pick`, `status`, a concise reason in `why` and a list of local reference keys in `refs`. Identify the strongest serious rival and the deciding consideration when qualified. Both requires affirmative support for both ideas on the same reading. Neither requires support for its own meaning. Uncertainty alone supports neither choice.

| Status | Pick | Meaning |
|---|---|---|
| fit | exact label | Clear fit |
| partial | exact label | Closest answer with a stated limitation |
| disputed | null | Rival answers equally defensible, name both |
| gap | null | Known position outside all four choices |
| reject | null | Premise rejected beyond the specific Neither |
| unknown | null | Insufficient evidence, specify what is missing |

Preserve the template keys, reviewer, protocol and digest. Use literal JSON null for abstentions. Set `model` to your model label or `unknown`, `date` to today's YYYY-MM-DD, `exposure` to prior participation or knowledge of the project's judgments or `none`, and `limitations` to research constraints or an empty string. Explain if no passages were checked.

Within each system's `sources`, use local keys such as `s1`. Each source has exactly four fields. Give `work` (author or tradition and title), `locator` (passage), `url` (direct HTTP or HTTPS link or null) and `access` (`checked` only for a passage opened and read in this review, `lead` for recall, search snippets or unverified citations). Only leads may have a null locator. Use empty sources and refs when necessary and finish provisionally if research tools are unavailable.

Run `node classify.js check ID`. Fix errors and confirm 22 decisions including abstentions. Return only the file path, validation result, number of votes and abstentions, and any material limitations.
