# What's Your Metaphysics?

Discover your philosophical worldview in 8 dimensions.

This interactive quiz maps your beliefs across fundamental metaphysical questions—from the nature of reality to the existence of the divine—and shows which systems are closest to your answers.

## Features

-   **8 Fundamental Dimensions**: Explore your stance on Ontology, Topology, Dynamics, Teleology, Manifestation, Divinity, Character, and Axiology.
-   **System Matching**: Compare your profile against 40 major philosophical systems, including Stoicism, Spinozism, Advaita Vedanta, Scientific Materialism, and more.
-   **Detailed Breakdown**: See every system tied for closest, next closest or furthest. Select a name to compare all eight dimensions.
-   **Commitment Selection**: Optional pre-quiz step to see how your results compare to a system you already identify with.
-   **AI quiz results** open on 13 revised evaluations across seven model families. Switch to Original for the archived results. Families compares the latest evaluated version of each family. History shows changes within one family. Each protocol has its own profiles, comparisons and downloads.
-   **Community Contribution** lets readers review a classification and open an editable GitHub issue draft with the current public position, statement and site version.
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
- [Deism and Subjective Idealism](compare.html?a=deism&b=subjective-idealism&differences=1) opens the two differing dimensions. Omit `differences=1` to show all eight.
- [Deism on the map](map.html?system=deism) opens its three closest neighbors. Use arrow keys and Enter in the list or on the map. Click or tap empty map space or use Reset to return to the overview. A single arrow points toward a closest match. Two arrows indicate a mutual match. Nearby systems and connections remain visible in the background wherever space allows.
- [Review Deism on Ontology](contribute.html?system=deism&dimension=ontology#classification) previews the public classification. The site sends no answers or commitment to GitHub. The reader decides whether to submit the draft there.

## Run locally

Use Node.js 20+, npm and Python 3.9+ from the project root. Both preview and build regenerate the AI report offline and need a Git checkout with commits `c9988c5` and `f2dba48`. If your clone is shallow, fetch the missing history first.

```sh
npm run dev
```

Open [the local preview](http://127.0.0.1:8765/). The preview serves only the public files and disables live Firebase configuration. The quiz works without statistics. The leaderboard shows its unavailable state. The map, typography, illustrations and image downloads use local assets and browser APIs.

Open the [local model index](http://127.0.0.1:8765/llm_results.html), [Opus comparison](http://127.0.0.1:8765/llm_results.html?protocol=original&view=compare), [family matrix](http://127.0.0.1:8765/llm_results.html?view=families), [GPT history](http://127.0.0.1:8765/llm_results.html?view=history&family=gpt) or [Claude Opus history](http://127.0.0.1:8765/llm_results.html?view=history&family=claude-opus). The preview generates the report at startup. Restart it after changing report inputs or the generator.

Run `npm run build` to write the public site to `dist/` with the existing Firebase configuration. The Method tab links to verified JSON and CSV files for the selected protocol. The combined files remain available at `data/ai-v1.json` and `data/ai-v1.csv` for existing clients. Publish only that directory. Serving the checkout directly could expose private files. Building does not deploy anything.

## Plan an AI study offline

Run `npm run ai:plan` to preview 20 evaluations of a placeholder model under the revised protocol. It keeps the concise human wording, hides philosophical answer names and counterbalances the options. Use `npm run ai:plan -- studies/pilot.json` for matched experiments on order, philosophical labels and example identity. Append `--save` for a private, reproducible prompt schedule. These commands send no requests. See the [evaluation methodology and study guide](docs/review-2026/ai-methodology.md) for the historical control and all nine comparisons.

## Collect or simulate a study

Run `npm run ai:collect -- studies/pilot.json --policy studies/example-policy.json` for an offline estimate with illustrative rates. Add `--simulate` to exercise collection with fabricated replies. The [collection guide](docs/review-2026/ai-collection.md) explains private journals, resuming, spending controls and the separate `--live` option for paid calls. No model SDK is required for this workflow.

## Review and prepare AI results

After the pilot simulation, run `npm run ai:review -- studies/pilot.json --policy studies/example-policy.json --simulate`. The [review guide](docs/review-2026/ai-publication.md) covers offline scores, model metadata, quotation decisions and local candidates. Only reviewed, explicitly selected studies can join the public archive.

## Rebuild the AI quiz report offline

Run `npm run ai:report` with Node.js 20+, Python 3.9+ and both historical Git snapshots listed below. The command verifies the 160 archived runs, adds any studies pinned in [the publication manifest](studies/published/manifest.json) and writes combined and protocol-specific JSON and CSV files to `release-artifacts/ai-v1/`. It makes no model requests and leaves the public site and archive untouched. See the [report format and reference protocol](docs/review-2026/ai-report.md).

## Prepare a release

Set the version and pinned recovery build in [release.json](release.json). Use `npm run release:rehearse` for an offline check of the working tree, including cached upgrades and recovery. With a clean committed candidate, `npm run release -- 1.7.0 --prepare` builds both packages without publishing. Substitute the configured version for subsequent releases.

Follow the [release guide](docs/review-2026/release-automation.md) for explicit deployment, verification, tagging and recovery. [Quiz checks](.github/workflows/test.yml) run on pull requests and master pushes. Only the separate [manual Pages workflow](.github/workflows/release.yml) deploys. The [v1.6.0 record](docs/review-2026/release-1.6.0.md) and [original counts transition](docs/review-2026/release-a.md) document the previous release and read-only database.

## Verify compatibility

Use a Git checkout containing commits `c9988c5` and `f2dba48` for archive replay. Install Python 3.9+ and Node.js 20+. Set `PYTHON` to select a particular Python executable if needed. Install browser test dependencies once with `npm ci --ignore-scripts`. Install the same headless Chromium shell used by CI with `npx playwright install --only-shell chromium`. To exercise installed desktop Chrome instead, run `QUIZ_BROWSER_CHANNEL=chrome npm run test:e2e`.

| Command | When to use it |
|---|---|
| `npm run test:fast` | Everyday edits. Checks the full distance digest, catalogue links, map generation and six browser journeys, including phone navigation. |
| `npm test` | All JavaScript and Python data tests, including the independent historical CSV replay. Uses only standard libraries. |
| `npm run test:e2e -- tests/quiz.spec.js` | One feature. Substitute `catalogue`, `leaderboard`, `guide`, `navigation`, `appearance`, `map` or `ai` for `quiz`. Omit the file for the entire browser suite. |
| `npm run test:full` | Offline rehearsal before release. Includes the [isolated rules test](#test-the-firestore-rules), all unit and browser tests, built Pages checks, and a cached upgrade and rollback against the pinned tag. Requires Java 21, `FIRESTORE_EMULATOR_JAR` and local Git tags. |

The development preview on port 8765 can stay open during testing. Playwright uses its own server on 8766 and blocks or mocks external services. No test needs a model SDK, API key or live database. [CI](.github/workflows/test.yml) runs the complete unit, browser, Pages and rules checks and verifies the committed release package. The local rehearsal additionally exercises the previous build in a populated browser cache.

Update [reviewed AI totals](tests/roster.js) separately when accepting new model studies. The data tests reconcile every published answer and score with the individual runs. Browser checks cover all published explanations, the two catalogue sizes, the Qwen tie, the Opus 4.7 invalid pick and displayed rounding. Keep release counts independent of the report generator.

The [baseline](docs/review-2026/v1-baseline.json) fixes the four public data files and every profile-to-system distance. The tests enumerate all 65,536 complete answers against 40 systems and replay the 160 model responses on their original catalogues. Do not update expected hashes automatically when a test fails. See the [implementation backlog](docs/review-2026/phase-1.md) for the compatibility policy and the [review](docs/review-2026/README.md) for the reconstruction method.

The shared scorer in `js/distance-calc.js` uses explicit option codes, ranks by integer distance and returns exact percentages. The quiz displays whole percentages and groups all systems at each distance. Alphabetical order only determines which breakdown opens first. Gaps use exact scores before rounding. Python tools invoke this same scorer through Node.js. Model summaries recover the exact v1 percentages from the archived per-run values before averaging. The original archive remains unchanged.

## Historical leaderboard and new submissions

Only the leaderboard loads Firebase. The historical series counts recorded first matches under the former alphabetical tie rule. It cannot tell us how many people took the quiz or how many tied. The quiz, Explore, Compare and Map use local data only for their results.

[Counting settings](js/counting.js) are independent.

- `historicalAsOf` is set to the verified UTC cutoff of 2026-12-13. The production leaderboard reads the frozen `system_stats` collection. Setting it to `null` disables reads and shows the unavailable state. Follow the [reconciliation procedure](docs/review-2026/phase-1.md#leaderboard-transition-and-recovery) before changing the cutoff.
- `submissionsEnabled` defaults to `false`. No submission service ships with this version. A future opt-in interface can supply `window.offerJointSubmission(ids)` to receive all closest system IDs once on completion when enabled. Changing the breakdown never triggers it. A separate service and counting policy are tracked in item 18.

The deployed [Firestore rules](firestore.rules) allow public reads of historical counts and deny client writes, including those from older versions. Building the site or publishing Pages does not modify the rules.

### Test the Firestore rules

Use Java 21 and the Firestore emulator JAR pinned by [CI](.github/workflows/test.yml). With `java` on PATH, run the following in a shell with `curl` and `shasum`. The download is only needed once. To use another Java executable, set `JAVA` to its path.

```sh
export FIRESTORE_EMULATOR_JAR="$(mktemp -d)/firestore.jar"
curl -fsSL https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.22.0.jar -o "$FIRESTORE_EMULATOR_JAR"
echo "9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c  $FIRESTORE_EMULATOR_JAR" | shasum -a 256 -c - &&
  npm run test:rules
```

The [test](tests/firestore.rules.js) starts a fresh emulator on loopback with a demo project and synthetic counts. It checks public reads, denied creates, increments and deletes, unchanged totals and denied access to a separate collection. It stops the emulator on completion.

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
├── leaderboard.html              # Historical first matches
├── llm_results.html              # AI model preferences
├── css/                          # Stylesheets
├── js/                           # Client-side JavaScript
├── data/                         # JSON data files
│   ├── dimensions.json           # Quiz dimensions and options
│   ├── systems.json              # Philosophical systems database
│   ├── systems_map.json          # Frozen v1 coordinates
│   ├── map-v1.3.json             # Derived neighborhood projection
│   └── batch_results.json        # LLM quiz results
└── scripts/                      # Offline tools
    ├── map-layout.js             # Evaluate and regenerate the v1.3 map
    ├── generate_map.py           # Earlier MDS and t-SNE experiments
    ├── quiz_llm.py               # Run quiz on LLMs
    └── run_batch_quiz.py         # Batch LLM testing (outputs to data/)
```

## Map projection

Run `node scripts/map-layout.js` to compare the original coordinates and three candidate fits. The [map review](docs/review-2026/map-1.3.0.md) describes the metrics, tradeoffs and regeneration instructions. The browser computes all neighbor groups directly from the quiz scores.

## Optional Python tools

For the pinned scientific packages use a Python 3.12 virtual environment with Node.js on PATH. Install only the dependencies needed for the tool you intend to run.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r scripts/requirements-map.txt
python scripts/generate_map.py
```

The map generator validates the input before fitting MDS or `--algo tsne`. Its default Euclidean distance on binary vectors equals the square root of the quiz distance. It writes `data/new_systems_map.json` for review. This optional experiment leaves both the baseline and v1.3 projections unchanged.

The legacy live scripts use the historical prompt style and do not run the new study plans. For legacy collection, install `python -m pip install -r scripts/requirements-models.txt` and provide `OPENROUTER_API_KEY` through the process environment. The scripts no longer read a key file. Inspect options with `python scripts/quiz_llm.py --help` and `python scripts/run_batch_quiz.py --help`. Live calls can incur charges. The batch runner writes `data/new_batch_results.json` by default and refuses to overwrite the frozen data. Choose a distinct `--output` to keep separate runs. Invalid quizzes are excluded from scoring and tracked separately from valid direct choices.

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
