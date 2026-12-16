# Second edition · 2.0H1 audit

Reviewed the local preview on December 16, 2026, starting from `0aa96f4`. The [release plan](plan-2.0.md) tracks the remaining work. The public site and hosted community service remain on v1.

## Editorial scope

Read the ten v2 pages, including the quiz setup, optional help, examples, result states, sharing controls, menus, correction form, community statistics and AI reports. Reviewed the 11 questions, 44 answer statements and examples, all 44 catalog descriptions, map summaries and reading recommendations, and the 484 placement notes for clarity and consistency with the chosen interpretations.

The audit preserved the questionnaire, catalog profiles, three cornerstones per system, scoring, map, prompts, original AI responses and quotations. It did not independently verify every philosophical claim against primary texts. The notes describe editorial readings. Contributors can suggest alternative interpretations.

## Changes readers will see

| Area | What changed |
|---|---|
| Quiz | Distinguished inclusion in Human perspectives from sharing a result with someone else. Clarified when the eleven answers are sent, what is retained and how the optional commitment works. Fixed wording for gaps smaller than one step and for exact matches. |
| How it works | Explained what choosing Neither means in the ontology example. Made the 24-step scale, averaging of system scores and ranking before rounding explicit. |
| Catalog and map | Clarified what opens when a visitor selects a position. Explained why disconnected groups can have similarities and why the link between Spinozism and Bohm’s Implicate Order goes one way. |
| Human perspectives | Distinguished match rates, conditional averages and voluntary identifications. Increased spacing between linked systems tied in a headline on small screens. |
| AI perspectives | Used public answer labels throughout model profiles, comparisons and lineage, including accessible labels. Distinguished valid quizzes, named selections and model versions. Clarified how the comparison matrix and lineage chart are calculated. Gave the methodology and individual score pages more specific browser titles. |
| Navigation | Labeled the footer link to the original site “Quiz archive (v1)”. |

## Placement notes

Twelve explanations changed across eight systems. All 484 stored answers matched their pre-audit values.

| System | Dimension | Editorial reason |
|---|---|---|
| Absolute Idealism | Purpose | Removed circular phrasing about development. |
| Monadology | Unity | Named the monads directly so the note stands on its own. |
| Neo-Confucianism | Modality | Distinguished the underlying pattern from particular events. |
| Platonism | Purpose, Divinity | Distinguished the craftsman’s intention from the divine status of the cosmos. |
| Pure Land Buddhism | Modality, Purpose, Divinity, Character | Used Amitābha consistently with the summary and description. |
| Scientific Materialism | Modality | Made clear that treating even the laws of nature as contingent is an interpretive choice. |
| Spinozism | Harmony | Explained how both helpful and harmful encounters follow necessarily from their causes. |
| Transcendental Empiricism | Modality | Distinguished an open path of development from the stronger claim that every fact could differ. |

## Verification

- `npm test` passed 83 Node and 42 Python tests. `npm run test:e2e` passed 132 Chromium tests. New coverage checks internal destinations and visible and accessible answer labels against the underlying AI counts.
- A separate local Chromium pass used axe-core 4.10.3 on 20 v2 page states at 1280 pixels in light mode and 320 pixels in dark mode. The first pass flagged two closely spaced links in the simulated community results. After the spacing change, the automated checks reported no violations, page errors or page-level horizontal overflow in those states. This does not certify accessibility or cover every browser or assistive technology.
- The rendered sample contained 368 distinct local URLs. Checked internal pages and fragments against rendered destinations, including the v1 archive, and fetched both AI downloads. Checked the 27 public model links and four GitHub destinations by HTTP status. The issue form redirected to sign-in. No draft, social post, quiz response or model request was sent externally.

## H2 handoff

The preview is served under `/v2/` with a loopback API, a local example board and preview-only notices. Verify the production build at the Pages project root and all links into and out of `/v1/`. Exclude sample controls and local-only language from production. Check the signed-off AI downloads and weighted service identifier. The current local archive is a rehearsal view. Capture and verify the final v1 totals only during the release sequence.
