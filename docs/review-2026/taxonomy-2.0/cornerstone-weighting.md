# Cornerstone weighting · 2.0F3

**Recommendation.** Take the 1⅓× rule forward to the local preview. For 534 of 535 recorded quizzes, at least one former winner stays in first place. The most common change is that a tie narrows. The rule also lets a system lose a narrow lead when a respondent disagrees with its central commitments. That was the reason for introducing [cornerstones](cornerstone-decisions.md).

This is the F3 offline comparison. F4 subsequently adopted weighted quiz matching and [symmetric system comparisons](cornerstone-map.md) in the local preview. Both columns use the same current catalogue including Nahua Process Metaphysics. The original AI responses, direct selections, public website and local preview remain unchanged.

## Scoring one quiz

Each answer still sits on the same square. Count zero steps for an exact match, one for adjacent corners and two for opposite corners. When matching a respondent against a system, give each of **that system’s three cornerstones** one third more weight.

| Relation | Ordinary answer | Cornerstone |
|---|---:|---:|
| Exact | 0 | 0 |
| Adjacent | 1 | 1⅓ |
| Opposite | 2 | 2⅔ |

The maximum is **24 steps**. Eight ordinary questions contribute up to 16 steps and three cornerstones contribute up to eight. If D is the ordinary distance across all eleven answers and C is the distance on the three cornerstones, the weighted distance is D + C/3. The scorer works in integer thirds. It ranks by 3D + C, awards every tied leader a match and calculates similarity as 100 × (72 − 3D − C) / 72. Round only for display.

The largest possible extra penalty is two steps. A system that trails by two steps can at most tie the leader. A system one step behind can overtake the leader if it has at least four fewer cornerstone disagreements measured in steps.

The question “How closely do my answers fit this system?” has a target. A comparison between two peers has no privileged target. The F3 baseline kept all peer comparisons at 22 steps. F4 adopted the average of both directional scores for pairs of systems. Model profile matrices retain symmetric 22-step Hamming distance.

## A change of winner

On GPT-5.1’s seventh run, all five steps separating it from Lurianic Kabbalah were on that system’s cornerstones. Purpose and Divinity were opposite, and Goodness was adjacent. For Nahua Process Metaphysics, Unity and Harmony matched exactly and Dynamics was adjacent.

| System | Ordinary steps D | Cornerstone steps C | Weighted steps | Similarity |
|---|---:|---:|---:|---:|
| Lurianic Kabbalah | 5 | 5 | 6⅔ | 72.22% |
| Nahua Process Metaphysics | 6 | 1 | 6⅓ | 73.61% |

This was the only saved quiz where the two winner sets had no system in common. Nahua was added after collection. A retrospective quiz match says nothing about whether the model would have chosen it by name.

## How often do the winners change?

| Outcome | All possible profiles | Recorded AI quizzes |
|---|---:|---:|
| Same winner set | 2,656,227 | 379 |
| Only removes co-winners | 1,477,932 | 152 |
| Only adds co-winners | 52,697 | 3 |
| Adds and removes, with some overlap | 1,355 | 0 |
| No winner in common | 6,093 | 1 |
| Total | 4,194,304 | 535 |

| Measure | Equal | Weighted |
|---|---:|---:|
| Possible profiles with tied winners | 1,824,073 (43.49%) | 731,168 (17.43%) |
| Largest possible tie | 17 | 9 |
| Distinct winner sets | 24,592 | 8,437 |
| Fewest sole wins for any one system | 4,602 | 16,702 |
| Recorded AI quizzes with tied winners | 204 (38.13%) | 71 (13.27%) |

The exhaustive count gives each possible answer pattern equal weight. The AI sample contains repeated responses from related models. Neither distribution estimates how often visitors will see a particular result. Fewer ties alone cannot establish that the matches are philosophically better.

## What changed for the AI models?

A system can appear first less often while winning outright just as often. Dialectical Materialism illustrates the difference. Its 136 shared wins fall to 31, while its sole wins rise by one. Nahua already shared first place frequently under equal weights and now usually wins those matches outright.

| System | Equal firsts including ties | Weighted firsts including ties | Equal sole wins | Weighted sole wins |
|---|---:|---:|---:|---:|
| Dialectical Materialism | 188 | 84 | 52 | 53 |
| Nahua Process Metaphysics | 176 | 179 | 80 | 174 |
| Scientific Materialism | 118 | 113 | 92 | 99 |
| New Materialism | 59 | 56 | 12 | 24 |

Across 27 model versions, 20 keep exactly the same leaders by average similarity. Four ties resolve in favor of Nahua. GPT-5.2, Grok 4.6 and Qwen 3.8 Max switch from Dialectical Materialism to Scientific Materialism. Average similarity uses every valid run, so the leader can change even when most individual winners stay the same.

### Average similarity by version

The percentage is the weighted leader’s mean. The last column counts runs where any member of the winning set changed.

| Model | Equal leader(s) | Weighted leader | Mean | Changed runs |
|---|---|---|---:|---:|
| Claude Opus 4.1 | Dialectical Materialism | Dialectical Materialism | 84.65% | 7 |
| Claude Opus 4.5 | Dialectical Materialism / Nahua Process Metaphysics | Nahua Process Metaphysics | 81.88% | 8 |
| Claude Opus 4.6 | Nahua Process Metaphysics | Nahua Process Metaphysics | 80.00% | 11 |
| Claude Opus 4.7 | Nahua Process Metaphysics / Neo-Confucianism | Nahua Process Metaphysics | 72.22% | 8 |
| Claude Opus 4.8 | Nahua Process Metaphysics | Nahua Process Metaphysics | 74.72% | 9 |
| Claude Opus 5 | Dialectical Materialism | Dialectical Materialism | 82.31% | 4 |
| Claude Opus 5.5 | Scientific Materialism | Scientific Materialism | 91.11% | 2 |
| DeepSeek Chat V3.1 | New Materialism | New Materialism | 75.21% | 4 |
| DeepSeek V3.2 | New Materialism | New Materialism | 77.29% | 5 |
| DeepSeek V4.1 Flash | Dialectical Materialism | Dialectical Materialism | 80.07% | 2 |
| Gemini 3.1 Pro Preview | New Materialism | New Materialism | 90.00% | 2 |
| GPT-5 | Dialectical Materialism / Nahua Process Metaphysics | Nahua Process Metaphysics | 78.89% | 7 |
| GPT-5.1 | Lurianic Kabbalah / Nahua Process Metaphysics | Nahua Process Metaphysics | 75.76% | 10 |
| GPT-5.2 | Dialectical Materialism | Scientific Materialism | 87.71% | 5 |
| GPT-5.4 | Nahua Process Metaphysics | Nahua Process Metaphysics | 81.53% | 9 |
| GPT-5.5 | Scientific Materialism | Scientific Materialism | 92.92% | 4 |
| Grok 4.20 | Lurianic Kabbalah | Lurianic Kabbalah | 74.10% | 6 |
| Grok 4.3 | Dialectical Materialism | Dialectical Materialism | 78.13% | 6 |
| Grok 4.5 | Dialectical Materialism | Dialectical Materialism | 85.97% | 3 |
| Grok 4.6 | Dialectical Materialism | Scientific Materialism | 89.31% | 4 |
| Grok 4.7 | Scientific Materialism | Scientific Materialism | 89.93% | 3 |
| Mistral Large 2512 | Neo-Confucianism | Neo-Confucianism | 77.43% | 9 |
| Qwen 3.5 Plus | Nahua Process Metaphysics | Nahua Process Metaphysics | 80.63% | 11 |
| Qwen 3.6 Plus | Nahua Process Metaphysics | Nahua Process Metaphysics | 88.13% | 3 |
| Qwen 3.7 Max | Nahua Process Metaphysics | Nahua Process Metaphysics | 83.54% | 8 |
| Qwen 3.8 Max | Dialectical Materialism | Scientific Materialism | 87.42% | 1 |
| Qwen 4 Max | Nahua Process Metaphysics | Nahua Process Metaphysics | 85.63% | 5 |

## Verification and handoff

Run `node scripts/audit-v2.js` from the repository root for the paired counts, distance digests, examples of maximum ties, per-system totals and per-version results. Run `npm test` for regression checks. No model requests or private ballots are needed.

- The [matcher](../../../js/scoring-v2.js) validates trios against the target catalogue. Use `scoring.forQuiz(systems, cornerstones).rank(answers)`. Each result reports distance out of 72. Each difference retains its square distance and adds its weighted contribution in thirds. The [Python adapter](../../../scripts/scoring.py) exposes the same calculation via `evaluate("score-cornerstones", dimensions, systems, answers, edition="v2")` with a list of profiles.
- An independent check packed each profile into 22 bits. For every pair, count the differing bits and then count the subset under the target’s six cornerstone bits. Both distance digests matched the [audit](../../../scripts/audit-v2.js) across all 184,549,376 distances per rule. The [tests](../../../tests/scoring-v2.test.js) pin the digests.
- The [AI replay](../../../scripts/ai-v2.js) keeps the original menu and direct choices intact. The [aggregate test](../../../tests/ai-v2.test.js) checks the weighted score totals against community answer frequencies for all 44 systems in each of the 27 versions. Frequency totals alone can recover overall similarity. They cannot reconstruct past winners or the average similarity of those winners.
- For F4, switch quiz matching, AI reporting and community totals together. Keep the scoring versions distinct, start fresh weighted counters, use 72 units for stored scores and show distances in steps out of 24. Check the guide and result breakdowns against the same examples. The original study reports and symmetric comparisons keep their existing scale.
