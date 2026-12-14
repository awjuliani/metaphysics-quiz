# Systems map for v1.3.0

The [v1.3.0 release](release-1.3.0.md) covers items 15 and 16. The map prioritizes the question “Which systems are closest to this one?” A reader comparing more distant systems should use Compare. The map and the exact neighbors are independent. Changing coordinates cannot change a score.

## What the reader sees

The overview draws one line for a pair if either system is among the other's closest matches. Hovering, focusing with the keyboard or selecting a system highlights its own closest group in gold. The other lines, dots and names stay dimmed for context. A single arrow points toward a closest match. Two opposed arrowheads mark a mutual match. The unselected overview has no arrowheads. The legend below the map stays in place, and reduced motion disables the arrow animation. For example, Stoicism points to Epicureanism, while Epicureanism points to New Materialism and Scientific Materialism. Every tie is included, regardless of line length. The browser uses the [v1 scorer](../../js/distance-calc.js) on the catalogue, removes the selected system before ranking and rounds only for display.

There are 55 distinct lines. Of these, 22 represent a mutual closest match and 33 represent a closest match in one direction, giving 77 directed relationships. Distance is symmetric. A pair is mutual precisely when the shared distance is the minimum for both endpoints. For example, Stoicism and Epicureanism are four steps apart in either order. The closest distance for Epicureanism is one step. The selection panel explains the reverse relationship once for a group with a shared minimum, or per row for mixed groups such as [Subjective Idealism](../../map.html?system=subjective-idealism).

Clicking or tapping empty map space with a system selected restores the full overview, clears the URL selection and resets the camera. Drags and multi-touch gestures preserve the selection.

Pinch over the plot on a touchscreen or trackpad to zoom the map. Browser zoom remains available elsewhere on the page. The button beside Reset expands the map, legend and controls to full screen. On browsers that restrict native fullscreen, the map fills the browser viewport. Use the same button to return to the page. The selected system and any manual zoom and pan carry over between views. If the map changes orientation, its center rotates with the projection.

The alphabetical list, search, point buttons and links from Systems lead to the same selection. Try [Animism](../../map.html?system=animism) and [Gnosticism](../../map.html?system=gnosticism). Their old adjacency was misleading. Their exact distance is 10 of 16. Each has neighbors at distance 5. [Kashmir Shaivism](../../map.html?system=kashmir-shaivism) has five neighbors at distance 4. Select a neighbor's name to move to it, or Compare to inspect both profiles.

## Layout review

For each of the 40 systems, order the other 39 by plotted distance and compare with the exact distances. Results below use the saved coordinate precision. Each comparison uses the same 780 unordered pairs for global stress.

| Layout | Closest point correct / 40 | Nearest relationships retained / 77 | Top 3 / 120 | Top 5 / 200 | Stress ↓ | Pairs under 24 px at 390 px ↓ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Frozen v1 coordinates | 18 | 34 | 67 | 142 | 0.2456 | 7 |
| Square-root distances, uniform scaling | 18 | 35 | 62 | 138 | 0.2641 | 7 |
| Direct quiz distances, uniform scaling | 17 | 33 | 71 | 147 | 0.2411 | 15 |
| **Neighborhood fit, uniform scaling** | **40** | **66** | **90** | **155** | 0.2851 | **0** |

- Closest point counts a success when the closest plotted point is any member of the true closest group. All 40 successes have a positive margin over the closest outsider.
- If the group has size k, count how many members occur among the first k plotted points. Sum over all systems to get the second measure. A relationship can count in both directions. The remaining 11 relationships are still drawn and listed on selection.
- Top 3 and top 5 credit each plotted neighbor whose quiz distance is at most the true third or fifth distance. All ties at the boundary qualify.
- Stress is the root sum of squared distance errors divided by the root sum of squared quiz distances, after fitting one optimal scale factor. The candidate sacrifices some overall distance accuracy to better preserve local order. All metrics describe the current catalogue used to fit these layouts. They do not predict performance on new systems.
- The last column uses Euclidean center separation in CSS pixels in Chrome at 390 × 850, with the same new renderer for every layout. The original row uses the frozen positions. The square-root fit is a fresh fit, so its differences from that row cannot be attributed purely to scaling. To reproduce the comparison, serve each candidate via a local Playwright route for the map JSON using the generator's artifact function. The tests check the actual shipped candidate.

## Reproduction and review

Run these at the repository root with Node 20 or later.

```sh
node scripts/map-layout.js
node --test tests/map.test.js
npm run test:e2e -- tests/map.spec.js
```

The [offline generator](../../scripts/map-layout.js) uses only Node's standard library and local modules. It validates the catalogue and computes the integer distance matrix in catalogue order. The [candidate file](../../data/map-v1.3.json) records the SHA-256 of the catalogue bytes and of the compact JSON matrix, the algorithm version, seed and scaling. Points are keyed by stable catalogue ID. The original [v1 coordinates](../../data/systems_map.json) and baseline remain frozen. Only an explicit `node scripts/map-layout.js --write` regenerates the derived file. Review the resulting diff and diagnostics before accepting changes.

The two reference fits use the same pseudorandom start and 600 gradient steps with adaptive per-coordinate rates. The neighborhood fit starts from the direct fit and takes another 600 steps. It weights small distances more strongly, penalizes inversions between closest systems and outsiders, adds weaker ordering constraints around ranks three and five, and discourages point crowding. After the first 200 steps it increases the penalty for an outsider beating the best true neighbor. Seed 19 was chosen after testing multiple starts for neighborhood retention, overall distortion and spacing. The parameters and seed are fixed for repeatability.

The generator centers the bounding box, reflects the horizontal axis for continuity and scales the longer side to 180 units. The browser preserves aspect ratio and rotates the view by a quarter turn in portrait maps. Zoom and pan apply to the entire projection. The renderer reserves space for arrowheads and prioritizes selected labels. Background names thin out independently of point positions when crowded. The axes have no philosophical interpretation.

For review, check the overview, a single match, a five-way tie, the list and search, keyboard focus, drag and pinch, a shared URL, and Reset in both themes. The [browser tests](../../tests/map.spec.js) verify all 40 nearest groups, scores, highlights, labels, comparison destinations, point spacing and first plotted neighbors at 320, 390 and 1280 pixels. Additional checks cover touch, keyboard, refresh, clipboard fallback, invalid IDs and incomplete data. Run the full test and Pages checks before release. No personal marker, submissions, new model runs or taxonomy changes are part of this version.

## Optional projection experiments

The historical [Python generator](../../scripts/generate_map.py) explores MDS and t-SNE. Run from the project root with Node on PATH and a Python 3.12 virtual environment.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r scripts/requirements-map.txt
python scripts/generate_map.py
```

The generator validates the catalogue before fitting. Its default Euclidean distance on binary vectors equals the square root of the quiz distance. Append `--algo tsne` for t-SNE or `--encoding onehot` to study a different distance. Each run replaces the ignored scratch output `data/new_systems_map.json`. The original coordinates and active v1.3 projection are unchanged.
