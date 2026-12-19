# What's Your Metaphysics?

[Take the quiz](https://metaphysicsquiz.com/quiz.html) · [What’s new in 2.1](docs/review-2026/release-2.1.0.md) · [How scoring works](https://metaphysicsquiz.com/improve.html#scoring)

Eleven questions map your views across 44 metaphysical systems. Each system has three cornerstone answers that carry one third more weight. Explore the [catalog](https://metaphysicsquiz.com/explore.html), [map](https://metaphysicsquiz.com/map.html), [Human perspectives](https://metaphysicsquiz.com/leaderboard.html) and [AI perspectives](https://metaphysicsquiz.com/llm_results.html). Run `npm run dev:v2` for a local preview.

The [first edition](https://metaphysicsquiz.com/v1/) remains playable with a frozen leaderboard and separate AI results. The following sections describe that edition.

## First-edition features

-   **8 Fundamental Dimensions**: Explore your stance on Ontology, Topology, Dynamics, Teleology, Manifestation, Divinity, Character, and Axiology.
-   **System Matching**: Compare your profile against 40 major philosophical systems, including Stoicism, Spinozism, Advaita Vedanta, Scientific Materialism, and more.
-   **Detailed Breakdown**: See every system tied for closest, next closest or furthest. Select a name to compare all eight dimensions.
-   **Commitment Selection**: Optional pre-quiz step to see how your results compare to a system you already identify with.
-   **AI perspectives** shows 19 revised evaluations across seven model families. Switch to Original for the archived results. Families compares the latest evaluated version of each family. Lineage shows changes within one family. Each protocol has its own profiles, comparisons and downloads.
-   **Community Contribution** lets readers review a classification and open an editable GitHub issue draft with the current public position, statement and site version.
-   **Leaderboard** shows counts, ranks and shares across 40 systems. Participation defaults on for an eligible browser. You can switch it off before starting or at the last question. A submission sends only the closest system IDs, the series and a random receipt.
-   **Explore** lets readers search by system, author or title in the recommended reading and copy a permanent link to any system.
-   **Compare** puts two systems side by side. Filter to their differences, read both statements and copy a link that restores the same view.
-   **Systems map** shows an approximate overview and highlights all exact nearest neighbors when you select a system. Search by name, follow connections, compare profiles or copy a neighborhood link.
-   **Social Sharing**: Share your results on X (Twitter), BlueSky, Threads, Facebook, Reddit, and LinkedIn with a custom generated image.
-   **Dark Mode**: Toggle between light and dark themes for comfortable viewing.
-   **Responsive Design**: Works seamlessly on desktop and mobile devices.

## Using the quiz

Choose concise or expanded wording. A commitment is optional and only affects the extra comparison on the results page. Each attempt shuffles the four choices once per question. Switching modes and going back preserve both the order and the answer. Use Tab to reach the answers, arrow keys to change the selection and Enter on Next to advance. Reloading starts a fresh attempt.

Results group all ties at each distance. Open an alignment row to read the system’s position and your choice. [How it works](improve.html) introduces the four positions, all eight dimensions and the catalogue profiles. Its [worked example](improve.html#scoring) lets you change one answer and see how similarity changes without affecting the catalogue or starting a quiz.

For ties, select a name to see its breakdown. With three or more tied systems, choose another to compare it with. Catalogue, comparison and correction links open in a new tab so the original tab keeps the completed quiz. A comparison measures the two public systems against one another. Quiz results measure each system against your answers.

Shares default to the closest group. Two-way ties name both systems and larger ties show a count. Check the option above the card to feature one system, including an optional commitment. Changing the selected system or group resets sharing to the closest group. The copied result includes a link to the quiz home without answers, query parameters or a saved profile. Image generation happens in the browser. Facebook shares the link only.

## Catalogue links

- [Deism](explore.html#deism) uses a permanent ID from [the catalogue index](js/catalogue.js). Preserve published IDs and aliases when updating names. Historical counters retain their original keys.
- The [v1.9 editorial pass](docs/review-2026/catalogue-1.9/editorial.md) applies [public descriptions and readings](data/editorial-v1.9.json) by ID. The catalogue index keeps both sets of titles. The original study menu and scored profiles in `data/systems.json` remain frozen.
- The [five approved changes](docs/review-2026/catalogue-1.9/placements.md) generate `data/systems-v1.9.json` and `data/map-v1.9.json` during the build. See [v1.9 release notes](docs/review-2026/release-1.9.0.md) for the rescore format, combined leaderboard and rollout order.
- [Deism and Subjective Idealism](compare.html?a=deism&b=subjective-idealism&differences=1) opens the two differing dimensions. Omit `differences=1` to show all eight.
- [Deism on the map](map.html?system=deism) opens its three closest neighbors. Use arrow keys and Enter in the list or on the map. Click or tap empty map space or use Reset to return to the overview. A single arrow points toward a closest match. Two arrows indicate a mutual match. Nearby systems and connections remain visible in the background wherever space allows.
- [Review Deism on Ontology](contribute.html?system=deism&dimension=ontology#classification) previews the public classification. The site sends no answers or commitment to GitHub. The reader decides whether to submit the draft there.

## Run locally

Use Node.js 20+, npm and Python 3.9+ from the project root. Both preview and build regenerate the AI report offline and need a Git checkout with commits `c9988c5` and `f2dba48`. If your clone is shallow, fetch the missing history first.

```sh
npm run dev
```

Open [the local preview](http://127.0.0.1:8765/). This preview uses the 980-result archive and never contacts the hosted leaderboard. The map, typography, illustrations and image downloads use local assets and browser APIs.

Run `npm run dev:v2` to compare the [second edition preview](http://127.0.0.1:8768/v2/) with the [first edition archive](http://127.0.0.1:8768/v1/). The [v2 quiz](http://127.0.0.1:8768/v2/quiz.html) uses eleven questions and 44 systems. Matches give each system’s three [cornerstones](docs/review-2026/taxonomy-2.0/cornerstone-decisions.md) one third more weight. The map and Compare Systems average both directions. The local [Human perspectives page](http://127.0.0.1:8768/v2/leaderboard.html) starts empty and resets on server restart. A separate opt-in allows commitments to count toward identification rates. The [illustrated example](http://127.0.0.1:8768/v2/leaderboard.html?demo=1) uses separate simulated results. The preview never connects to the hosted service. The two-edition Pages build requires a frozen public v1 leaderboard. See the [second edition plan](docs/review-2026/plan-2.0.md) and [community handover](docs/review-2026/community-2.0.md).

Open the [local model index](http://127.0.0.1:8765/llm_results.html), [Opus comparison](http://127.0.0.1:8765/llm_results.html?protocol=original&view=compare), [family matrix](http://127.0.0.1:8765/llm_results.html?view=families), [GPT lineage](http://127.0.0.1:8765/llm_results.html?view=history&family=gpt), [Claude Opus lineage](http://127.0.0.1:8765/llm_results.html?view=history&family=claude-opus), [DeepSeek lineage](http://127.0.0.1:8765/llm_results.html?view=history&family=deepseek-chat) or [Grok lineage](http://127.0.0.1:8765/llm_results.html?view=history&family=grok-fast). The preview generates the report at startup. Restart it after changing report inputs or the generator.

Use `npm run build:rehearsal` for a local package and `npm run release:rehearse` for offline browser checks. Once the final v1 snapshot is pinned, `npm run build` writes v2 at the root of `dist/` with the archive at `dist/v1/`. Only the verified production output is suitable for Pages. Serving the checkout directly could expose private files. Building does not deploy anything.

In the v2 quiz, **Share image** and **Download image** use the same locally rendered PNG. The mandala reveals all eleven answers. Browsers that support sharing PNG files offer both actions. **Copy result** includes only the displayed result and the quiz homepage URL.

The [homepage link preview](v2/social-preview.jpg) is a separate, public image. To refresh it after a design change, run `node scripts/social-preview.js` with Playwright Chromium installed. Review and commit the rendered JPEG alongside any updates to [the social metadata](v2/social-meta.html).

The [local AI perspectives preview](http://127.0.0.1:8768/v2/llm_results.html) rebuilds results for 30 model versions from the checked-in studies without an API key. See the [v2 protocol and results](docs/review-2026/ai-2.0.md) for coverage, exclusions and offline review. The original study instructions below still apply to the first edition.

## Plan an AI study offline

Run `npm run ai:plan` to preview 20 evaluations of a placeholder model under the revised protocol. It keeps the concise human wording, hides philosophical answer names and counterbalances the options. Use `npm run ai:plan -- studies/pilot.json` for matched experiments on order, philosophical labels and example identity. Append `--save` for a private, reproducible prompt schedule. These commands send no requests. See the [evaluation methodology and study guide](docs/review-2026/ai-methodology.md) for the historical control and all nine comparisons.

## Collect or simulate a study

Run `npm run ai:collect -- studies/pilot.json --policy studies/example-policy.json` for an offline estimate with illustrative rates. New studies default to 8,192 output tokens per request. An explicit `maxTokens` overrides this limit. Add `--simulate` to exercise collection with fabricated replies. The [collection guide](docs/review-2026/ai-collection.md) explains private journals, resuming, spending controls and the separate `--live` option for paid calls. No model SDK is required for this workflow.

## Review and prepare AI results

After the pilot simulation, run `npm run ai:review -- studies/pilot.json --policy studies/example-policy.json --simulate`. The [review guide](docs/review-2026/ai-publication.md) covers offline scores, model metadata, quotation decisions and local candidates. Only reviewed, explicitly selected studies can join the public archive.

## Rebuild the AI quiz report offline

Run `npm run ai:report` with Node.js 20+, Python 3.9+ and both historical Git snapshots listed below. The command verifies the 160 archived runs, adds any studies pinned in [the publication manifest](studies/published/manifest.json) and writes combined and protocol-specific JSON and CSV files to `release-artifacts/ai-v1/`. It makes no model requests and leaves the public site and archive untouched. See the [report format and reference protocol](docs/review-2026/ai-report.md).

## Prepare a release

Set the version and pinned recovery build in [release.json](release.json). Use `npm run release:rehearse` for an offline check of the working tree, including cached upgrades and recovery. After the [v1 freeze](docs/review-2026/release-2.0.0.md#h4--authorized-cutover-only), with a clean committed candidate, `npm run release -- 2.0.0 --prepare` builds both packages without publishing. Substitute the configured version for subsequent releases.

Follow the [release guide](docs/review-2026/release-automation.md) for explicit deployment, verification, tagging and recovery. [Quiz checks](.github/workflows/test.yml) run on pull requests and master pushes. Only the separate [manual Pages workflow](.github/workflows/release.yml) deploys. The [v1.6.0 record](docs/review-2026/release-1.6.0.md) and [original counts transition](docs/review-2026/release-a.md) document the previous release and read-only database.

## Verify compatibility

Use a Git checkout containing commits `c9988c5` and `f2dba48` for archive replay. Install Python 3.9+ and Node.js 20+. Set `PYTHON` to select a particular Python executable if needed. Install browser test dependencies once with `npm ci --ignore-scripts`. Install the same headless Chromium shell used by CI with `npx playwright install --only-shell chromium`. To exercise installed desktop Chrome instead, run `QUIZ_BROWSER_CHANNEL=chrome npm run test:e2e`.

| Command | When to use it |
|---|---|
| `npm run test:fast` | Everyday edits. Checks the full distance digest, catalogue links, map generation and six browser journeys, including phone navigation. |
| `npm test` | All JavaScript and Python data tests, including the independent historical CSV replay. Uses only standard libraries. |
| `npm run test:e2e -- tests/quiz.spec.js` | One feature. Substitute `catalogue`, `leaderboard`, `guide`, `navigation`, `appearance`, `map` or `ai` for `quiz`. Omit the file for the entire browser suite. |
| `npm run test:full` | Offline rehearsal before release. Includes the [isolated rules test](#test-the-firestore-rules), all unit and browser tests, built Pages checks, and a cached upgrade and rollback against the pinned tag. Requires Java 21, `FIRESTORE_EMULATOR_JAR` and local Git tags. |

The development preview on port 8765 can stay open during testing. Playwright uses its own server on 8766 and blocks or mocks external services. No test needs a model SDK, API key or live database. [CI](.github/workflows/test.yml) runs the complete unit, browser, Pages and rules checks including a cached rollback to the tagged build. Once the final snapshot is pinned, CI also verifies the committed production package.

Update [reviewed AI totals](tests/roster.js) separately when accepting new model studies. The data tests reconcile every published answer and score with the individual runs. Browser checks cover all published explanations, the two catalogue sizes, the Qwen tie, the Opus 4.7 invalid pick and displayed rounding. Keep release counts independent of the report generator.

The [baseline](docs/review-2026/v1-baseline.json) fixes the four public data files and every profile-to-system distance. The tests enumerate all 65,536 complete answers against 40 systems and replay the 160 model responses on their original catalogues. Do not update expected hashes automatically when a test fails. See the [implementation backlog](docs/review-2026/phase-1.md) for the compatibility policy and the [review](docs/review-2026/README.md) for the reconstruction method.

The shared scorer in `js/distance-calc.js` uses explicit option codes, ranks by integer distance and returns exact percentages. The quiz displays whole percentages and groups all systems at each distance. Current titles order the breakdowns. The leaderboard uses the original title order for tie credit. Gaps use exact scores before rounding. Python tools invoke this same scorer through Node.js. Model summaries recover the exact v1 percentages from the archived per-run values before averaging. The original archive remains unchanged.

## Community and historical leaderboards

[The 1.8A methodology](docs/review-2026/leaderboard-1.8.md) describes the proposed growing leaderboard, voluntary participation and the future operator switch. Run `npm run leaderboard:audit` to reproduce the offline tie analysis, including a replay of the revised AI studies. This command reads public data only and writes nothing. The Pages build uses the reviewed API in [release.json](release.json). Cloud Run controls write availability independently. Both development servers stay isolated from the hosted API.

[The frozen snapshot](data/first-matches-v1.json) contains 980 recorded first matches across 40 systems as of 13 December 2026. The earlier quiz chose the first alphabetical system in a tie and allowed repeat visits. The v1.9 board combines that archive with separate v1.8 and v1.9 aggregates without rescoring past submissions. These counts cannot establish unique participation or tie rates. New contributions go to a separate database. They never change the archive.

Only [the leaderboard](leaderboard.html) loads the snapshot. Its [reader](js/stats.js) resolves permanent IDs through the catalogue, checks the file's integrity and displays an unavailable state with Retry if the snapshot fails. The [packager](scripts/package-release.py) pins the same SHA-256. The [migration notes](docs/review-2026/plan-1.7.0.md#historical-leaderboard-verification) record the checks against the frozen archive. Keep private backups outside this repository.

Try the [local service, quiz and leaderboard](leaderboard/README.md) with `npm run dev:community` after configuring the local emulator below. This preview starts at 980 and uses only a disposable database. After contributing, switch between result breakdowns to see each system’s rank and share. “View on leaderboard” highlights the selected system.

The quiz works locally if the service is unavailable. The [deployed rules](firestore.rules) still protect the original collection against writes from older clients. Building or publishing Pages never changes those rules.

### Test the Firestore rules

Use Java 21 and the Firestore emulator JAR pinned by [CI](.github/workflows/test.yml). With `java` on PATH, run the following in a shell with `curl` and `shasum`. The download is only needed once. To use another Java executable, set `JAVA` to its path.

```sh
export FIRESTORE_EMULATOR_JAR="$(mktemp -d)/firestore.jar"
curl -fsSL https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.22.0.jar -o "$FIRESTORE_EMULATOR_JAR"
echo "9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c  $FIRESTORE_EMULATOR_JAR" | shasum -a 256 -c - &&
  npm run test:rules
```

The [access tests](tests/firestore.rules.js) run on loopback with demo projects and synthetic counts. The [1.8D recovery drill](tests/leaderboard-recovery.js) also checks the separate private rules, pauses contributions, exports the emulator, restores into a fresh instance, checks both counting methods and retries earlier receipts. Both tests stop their emulators on completion.

See [hosted service operations](leaderboard/README.md#hosted-service) for the independent submission switch. To check the local candidate against the hosted public read endpoint, run `npm run build && node scripts/check-pages.js --hosted-leaderboard`. This optional check opts out before completing the quiz and blocks all submissions.

## Project Structure

```
metaphysics-quiz/
├── index.html                    # Landing page
├── quiz.html                     # Main quiz interface
├── explore.html                  # Browse systems
├── compare.html                  # Compare two systems
├── dimensions.html               # Explore quiz dimensions
├── map.html                      # 2D visualization of systems
├── improve.html                  # Interactive guide to the taxonomy and scoring
├── contribute.html               # Classification suggestions and issue reporting
├── leaderboard.html              # Community rankings and historical archive
├── llm_results.html              # AI model preferences
├── css/                          # Stylesheets
├── js/                           # Client-side JavaScript
├── data/                         # JSON data files
│   ├── dimensions.json           # Quiz dimensions and options
│   ├── systems.json              # Philosophical systems database
│   ├── systems_map.json          # Frozen v1 coordinates
│   ├── map-v1.3.json             # Derived neighborhood projection
│   ├── first-matches-v1.json     # Historical public counts and cutoff
│   └── batch_results.json        # Original model archive
├── studies/                      # AI plans, execution policies and reviewed studies
└── scripts/                      # Offline tools
    ├── map-layout.js             # Evaluate and regenerate the v1.3 map
    ├── plan_study.py             # Prepare reproducible AI evaluations
    ├── collect_study.py          # Simulate, collect or resume a study
    └── review_study.py           # Review results before publication
```

## Map projection

Run `node scripts/map-layout.js` to compare the original coordinates and three candidate fits. The [map review](docs/review-2026/map-1.3.0.md) describes the metrics, tradeoffs and regeneration instructions. The browser computes all neighbor groups directly from the quiz scores.

For research, see the [optional MDS and t-SNE experiments](docs/review-2026/map-1.3.0.md#optional-projection-experiments). The website, tests and AI study pipeline require no scientific Python packages or model SDK. The [collector migration guide](docs/review-2026/ai-collection.md#migrating-from-the-original-runners) covers earlier single-model, batch and sequential workflows.

## Technologies Used

-   **HTML5**: Semantic structure.
-   **CSS3**: Custom styling with CSS variables for theming.
-   **Vanilla JavaScript (ES6+)**: Logic for the quiz, scoring, and UI updates.
-   Local system fonts, an SVG orbit mark and a canvas illustration shared by the homepage and downloadable cards.
-   Native buttons and pointer events render and navigate the map using the published coordinates.

## Contributing

This project is an open-source effort to map the landscape of metaphysical thought. We strive for accuracy and neutrality, but there is always room for improvement.

If you find issues with any of the entries, disagree with a classification, or would like to suggest improvements or new systems, we encourage you to get involved. All contributions will be reviewed and taken into consideration for future updates.

-   [Submit an Issue](https://github.com/awjuliani/metaphysics-quiz/issues) - Report bugs or suggest improvements
-   [Submit a Pull Request](https://github.com/awjuliani/metaphysics-quiz/pulls) - Contribute code or content changes

## Credits

Conceptualized and developed by Arthur Juliani ([@awjuliani](https://github.com/awjuliani)). Special thanks to [@taylorlapeyre](https://github.com/taylorlapeyre) for his valuable insights and suggestions during the process of refining the taxonomy and the user interface.
