# v1.6.0 · Revised AI evaluations and family comparisons

> Historical release record. Use the [current release and recovery guide](release-automation.md) for new deployments.

**14 December 2026.** The reviewed public files come from `30ae1f5ccdcd4545837ffc852440ea25d1223af2`. The release record changes documentation only. The annotated tag records the deployed revision, workflow, UTC completion time and live checks after acceptance.

## Scope and interpretation

Revised opens with 13 model versions across seven families, each with the same 20 presentation schedules. All 260 quizzes were complete. Of the 260 independent direct choices, 259 named a valid system. Claude Opus 4.7 returned an invalid system name on run 16. Its quiz still counts and its direct results use 19 as the denominator. A truncated Qwen setup study was excluded. The complete replacement used an 8,192-token limit. Other published runs used 2,048.

Original preserves eight archived evaluations, 160 quizzes and 155 valid direct choices. The two protocols have separate views and downloads. Changes in wording, menus and administration limit comparisons across protocols. The private GPT-5.1 reference replication is excluded. The [methodology](ai-methodology.md), [collection guide](ai-collection.md) and [review procedure](ai-publication.md) explain how to repeat or extend the studies.

Families selects the latest evaluated release in each family within the chosen protocol. History follows individual GPT and Claude Opus versions. For these complete 20-run studies, each off-diagonal cell averages all 400 cross-model pairs. A diagonal cell measures consistency over 190 distinct pairs of runs. Both use the same v1 quiz scoring. The [report contract](ai-report.md) describes links and exports.

## Local verification

- All 30 JavaScript tests, 34 Python tests, 82 Playwright tests and the isolated Firestore rules test passed. The human questionnaire, 40 systems, distance function, map data and read-only counting policy are unchanged.
- The historical CSV replay matched byte for byte, including verification of 5,560 stored scores. Both Original downloads match the corresponding v1.5.0 exports. The [manifest](../../studies/published/manifest.json) pins only the 13 reviewed studies. The packager checks six generated file hashes. Private journals, credentials and raw replies stay outside the build.
- The built site passed checks for 10 pages and 229 local destinations at widths of 390 and 1280 pixels. The matrix check waits for data to load before counting all 49 entries. Hundreds of quotes and score rows were checked against individual runs.
- JavaScript, CSS and the combined AI report request carry the release version. In Chrome and WebKit, simulated phone and desktop sessions loaded v1.5.0, upgraded to v1.6.0, returned to v1.5.0 and upgraded again with the same browser cache. Both releases showed the expected model counts. These were browser simulations.

## Release and recovery

| Reviewed package | Public files | ZIP SHA-256 |
|---|---:|---|
| v1.6.0 | 42 | `1a948527e812c79fad8cba9404d3bb60be60323efa8fe5e01cbd262bbef3253c` |
| [v1.5.0](release-1.5.0.md) | 38 | `729bedb931c21e4acdaeb4a281a6ab8f3546214d912c47d6b78a663c47fa650f` |

1. Reproduce the candidate in a clean checkout with full history. Run `npm run release:package`, compare the ZIP with the reviewed digest and run `node scripts/check-pages.js`. No model calls are required.
2. Follow the [operator checklist](release-a.md#operator-checklist). After master CI passes, dispatch the manual Pages workflow from the reviewed master revision with `candidate` and the verified SHA-256. Leave Firestore unchanged.
3. Verify every live file against the manifest and check the site root. Exercise returning and fresh visitors on phone and desktop, the protocol switch, family matrix, histories, a quote, both download pairs, tied quiz, comparison, map and 980 historical matches. Tag only after verification.

For a regression, restore the tracked [v1.5.0 tree](https://github.com/awjuliani/metaphysics-quiz/tree/f5c0dde68419a54a66f711fea253caacabf56232) in a reviewed commit, preserving unrelated later changes. Use its release tools in a clean build directory. Verify the previous digest above and deploy with `candidate`. The workflow's `fallback` selects the much older Phase 1A build. Repeat live checks and keep submissions disabled.
