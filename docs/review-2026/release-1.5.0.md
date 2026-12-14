# v1.5.0 · AI quiz results · Release record

**13 December 2026.** The reviewed public files come from `e27dc6f286f60659075349a45694292fe84d3c7e`. The annotated release tag records the deployed revision, workflow run, live verification and recovery decision.

## What readers can explore

AI quiz results joins Systems and How it works in the desktop header. The mobile menu keeps it under Research. On the homepage, the sun retains its engraved rays without a halo or pulse. On desktop, the sky and stars fade gradually across the full viewport, reaching the background colour at the edges even on ultrawide displays.

The model index separates average similarity, first-place appearances and direct choices. Each profile shows all eight dimensions, the original explanations and a sortable system table. The comparison and history views use the same 40-system catalogue. The seven earlier models also have a 34-system option in their score tables. The original direct-choice menus remain separate.

History currently covers Claude Opus 4.5 and 4.6. Readers can follow any dimension or system across versions. Release order is known, but exact request dates, settings and protocols are unknown. The questions and direct-choice menus changed, so a difference between versions cannot be attributed to model changes alone. See the [report and protocol notes](ai-report.md).

## Local evidence

- All 21 JavaScript tests, eight Python tests, 78 Playwright tests and the isolated Firestore rules test passed. No model calls or production writes were made. The [frozen data](v1-baseline.json), 2,621,440 profile-to-system distances, map layout, human quiz scoring and leaderboard policy remain unchanged.
- The replay reproduced the historical CSV byte for byte. All 160 quizzes, 5,560 stored scores, 155 valid direct choices, five missing picks, 43 original joint first places and 13 changes of nearest set reconciled. The published CSV was parsed separately and checked against the replay. Both generated downloads matched the offline exports.
- Browser checks covered all 155 explanations, 256 answer percentages and 558 system rows across common and original catalogues. Qwen3 Max has two common mean leaders at 76.5625%. For Opus 4.6, Transcendental Empiricism leads on average at 76.25% and came first once. Evolutionary Theism came first seven times, including ties.
- Panentheism appeared in 20 of 20 reconstructed Opus 4.5 quizzes and 11 of 20 for 4.6. Both versions directly selected Process Philosophy in 20 of 20 valid responses. Their menus contained 34 and 40 systems respectively.
- A simulated undated third release and a separate repeat study passed through the report generator and browser. Reversing input order preserved the timeline and the original profile link. Comparing the first and third versions retained separate denominators. A five-version layout passed at 320, 390, 768 and 1280 pixels. All simulations stay in tests.
- Verification caught a case where a study with no valid quizzes hid the entire report. Valid direct choices now remain available. Keyboard users can close a breakdown without moving focus. A test fixture initially shared run objects between studies. It now uses independent copies.
- Chrome and WebKit checks covered the homepage at 12 widths between 320 and 2160 pixels, including the header breakpoint. The initial transparent sky mask produced vertical bands. The homepage now blends colours into the opaque page background and dithers before rounding. Screenshot checks in both themes at 1× and 2× pixel density showed smaller colour steps between adjacent columns. The downloaded card illustration matched v1.4.1 pixel for pixel in Chrome.
- The built Pages check covered ten pages and 221 unique local destinations at 390 and 1280 pixels. Chrome and WebKit loaded the previous release, candidate, previous release and candidate again using one browser cache at each width. Both builds loaded the homepage, quiz and expected model view. The candidate also passed profile, history, comparison, catalogue switching and method checks. These were browser simulations. No physical handset or live deployment was tested.

## Build comparison

| Local payload | Public files | ZIP SHA-256 |
|---|---:|---|
| v1.5.0 | 38 | `729bedb931c21e4acdaeb4a281a6ab8f3546214d912c47d6b78a663c47fa650f` |
| Tagged [v1.4.1](release-1.4.1.md) | 34 | `8901b22725be4ab50a433d1c0833ede7197d85e900ef94d1a9970185bbce4de9` |

The committed build matched the rehearsal ZIP byte for byte. The local rehearsal reproduced the tagged ZIP and applied the same deterministic file order and metadata to the candidate. It compared all 38 files with their source bytes or pinned export hashes. Four files were added to the site, namely `css/ai-results.css`, `js/ai-data.js`, `data/ai-v1.csv` and `data/ai-v1.json`. Scripts and styles use the v1.5.0 cache version.

## Verification and publication

1. Follow the [clean checkout checks](release-a.md#reproduce-before-release) with the full Git history. Run `npm run release:package` and `node scripts/check-pages.js`. The packager checks committed bytes and both export hashes. Compare the resulting ZIP with the rehearsal digest. Investigate any difference before approving a digest.
2. Follow the [operator checklist](release-a.md#operator-checklist). Confirm the GitHub Actions source, master-only environment and passing CI. Only after approval, deploy the verified committed digest using the manual workflow on master with `candidate`. Leave Firestore unchanged.
3. Compare the live root and all public files with the manifest. Check cached and fresh sessions on mobile and desktop. Verify the two Opus versions, Qwen tie, one shared quote, both catalogue sizes and both downloads. Repeat the tied quiz, comparison, map and 980 historical first-match checks. Confirm no quiz writes. Record the revision, digest, workflow, time and outcome before tagging.

## Recovery

Restore the tracked v1.4.1 tree at `e8b96d9d0ca28049b8ae7721cb7fddfb6b34f76a` in a new reviewed commit, preserving any later unrelated work. Use a clean build directory and the restored release tools. Verify the v1.4.1 digest above, deploy using `candidate` and repeat the live checks. Keep submissions disabled. The workflow's `fallback` selects the much older Phase 1A build.
