# What's Your Metaphysics?

Discover your philosophical worldview in 8 dimensions.

This interactive quiz maps your beliefs across fundamental metaphysical questions—from the nature of reality to the existence of the divine—and matches you with the historical system that best fits your views.

## Features

-   **8 Fundamental Dimensions**: Explore your stance on Ontology, Topology, Dynamics, Teleology, Manifestation, Divinity, Character, and Axiology.
-   **System Matching**: Compare your profile against 40 major philosophical systems, including Stoicism, Spinozism, Advaita Vedanta, Scientific Materialism, and more.
-   **Detailed Breakdown**: See exactly where you align and diverge with your top match and runner-up.
-   **Commitment Selection**: Optional pre-quiz step to see how your results compare to a system you already identify with.
-   **LLM Preferences**: See how major AI models (like GPT-4, Claude 3, Gemini) answer the quiz and align with different metaphysical systems.
-   **Community Contribution**: A dedicated "Improve the Taxonomy" page where you can help refine the system classifications.
-   **Explore Page**: Browse all systems with detailed breakdowns, including primary source recommendations and Wikipedia links.
-   **Compare Page**: Select any two systems to see a side-by-side comparison of their dimensional values.
-   **Map Visualization**: View a 2D projection of the metaphysical landscape to see how systems cluster together.
-   **Social Sharing**: Share your results on X (Twitter), BlueSky, Threads, Facebook, Reddit, and LinkedIn with a custom generated image.
-   **Dark Mode**: Toggle between light and dark themes for comfortable viewing.
-   **Responsive Design**: Works seamlessly on desktop and mobile devices.

## Run locally

Use Node.js 20+ and npm from the project root.

```sh
npm run dev
```

Open [the local preview](http://127.0.0.1:8765/). The preview serves only the public files and disables live Firebase configuration. The quiz works without statistics. The leaderboard shows its unavailable state. The map normally loads D3 from a CDN.

Run `npm run build` to copy the public site to `dist/` with the existing Firebase configuration. Publish only that directory. Serving the checkout directly could expose private files or allow test completions to affect the public counters. Building does not deploy anything.

## Verify compatibility

Use a Git checkout containing commits `c9988c5` and `f2dba48` for archive replay. Install Python 3.9+ and Node.js 20+. Set `PYTHON` to select a particular Python executable if needed. The unit tests use only the standard libraries.

```sh
npm test
npm ci --ignore-scripts
npm run test:e2e
```

The browser tests use installed Google Chrome on macOS. On Linux or Windows install the pinned browser with `npx playwright install chromium` after `npm ci`. Leave port 8765 free. Playwright starts its own preview, supplies D3 locally and blocks or mocks external services. The tests require no model SDK, API key or live database. [CI](.github/workflows/test.yml) also checks a fresh build and regenerates the historical CSV.

The [baseline](docs/review-2026/v1-baseline.json) fixes the four public data files and every profile-to-system distance. The tests enumerate all 65,536 complete answers against 40 systems and replay the 160 model responses on their original catalogues. Do not update expected hashes automatically when a test fails. See the [implementation backlog](docs/review-2026/phase-1.md) for the compatibility policy and the [review](docs/review-2026/README.md) for the reconstruction method.

The shared scorer in `js/distance-calc.js` uses explicit option codes, ranks by integer distance and returns exact percentages. The quiz still presents ties alphabetically and records the first match. Python tools invoke this same scorer through Node.js. Model summaries recover the exact v1 percentages from the archived per-run values before averaging. The original archive remains unchanged.

## Project Structure

```
metaphysics-quiz/
├── index.html                    # Landing page
├── quiz.html                     # Main quiz interface
├── explore.html                  # Browse systems
├── compare.html                  # Compare two systems
├── dimensions.html               # Explore quiz dimensions
├── map.html                      # 2D visualization of systems
├── improve.html                  # Contribution page
├── leaderboard.html              # Recorded matches
├── llm_results.html              # AI model preferences
├── css/                          # Stylesheets
├── js/                           # Client-side JavaScript
├── data/                         # JSON data files
│   ├── dimensions.json           # Quiz dimensions and options
│   ├── systems.json              # Philosophical systems database
│   ├── systems_map.json          # Pre-computed 2D map coordinates
│   └── batch_results.json        # LLM quiz results
└── scripts/                      # Python backend tools
    ├── generate_map.py           # Generate map coordinates
    ├── quiz_llm.py               # Run quiz on LLMs
    └── run_batch_quiz.py         # Batch LLM testing (outputs to data/)
```

## Optional Python tools

For the pinned scientific packages use a Python 3.12 virtual environment with Node.js on PATH. Install only the dependencies needed for the tool you intend to run.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r scripts/requirements-map.txt
python scripts/generate_map.py
```

The map generator validates the input before fitting MDS or `--algo tsne`. Its default Euclidean distance on binary vectors equals the square root of the quiz distance. It writes `data/new_systems_map.json` for review. The published coordinates remain in `data/systems_map.json`.

For live model collection, install `python -m pip install -r scripts/requirements-models.txt` and provide `OPENROUTER_API_KEY` through the process environment. The scripts no longer read a key file. Inspect options with `python scripts/quiz_llm.py --help` and `python scripts/run_batch_quiz.py --help`. Live calls can incur charges. The batch runner writes `data/new_batch_results.json` by default and refuses to overwrite the frozen data. Choose a distinct `--output` to keep separate runs. Invalid quizzes are excluded from scoring and tracked separately from valid direct choices.

## Technologies Used

-   **HTML5**: Semantic structure.
-   **CSS3**: Custom styling with CSS variables for theming.
-   **Vanilla JavaScript (ES6+)**: Logic for the quiz, scoring, and UI updates.
-   **Google Fonts**: Typography (Outfit and Playfair Display).
-   **D3.js** renders the interactive map.

## Contributing

This project is an open-source effort to map the landscape of metaphysical thought. We strive for accuracy and neutrality, but there is always room for improvement.

If you find issues with any of the entries, disagree with a classification, or would like to suggest improvements or new systems, we encourage you to get involved. All contributions will be reviewed and taken into consideration for future updates.

-   [Submit an Issue](https://github.com/awjuliani/metaphysics-quiz/issues) - Report bugs or suggest improvements
-   [Submit a Pull Request](https://github.com/awjuliani/metaphysics-quiz/pulls) - Contribute code or content changes

## Credits

Conceptualized and developed by Arthur Juliani ([@awjuliani](https://github.com/awjuliani)). Special thanks to [@taylorlapeyre](https://github.com/taylorlapeyre) for his valuable insights and suggestions during the process of refining the taxonomy and the user interface.
