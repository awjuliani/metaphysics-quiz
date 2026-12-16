# Pages release guide

[Maintenance plan](plan-1.7.0.md) · [Previous release](release-1.6.0.md) · [Workflow](../../.github/workflows/release.yml)

Run from the repository root with Node 20+, Python 3.9+, full Git history and tags, and dependencies installed with `npm ci --ignore-scripts`. Install the pinned test browser with `npx playwright install --only-shell chromium`. Release rehearsals and live checks also use desktop Chrome on macOS. All paths under `release-artifacts/` are private generated output. No command needs an OpenRouter key.

## Rehearse without publishing

1. Set the next version in [release.json](../../release.json). Pin the last accepted annotated tag's version, full revision and reviewed ZIP SHA-256 under `previous`. Review those pins against the tag and release record. Retain the previous package and manifest.
2. Run `npm run release:rehearse` while editing. It builds the working tree, visits all pages under the Pages prefix with a synthetic leaderboard, rebuilds the previous release from its pinned tag in a temporary local clone and verifies its digest. It tests upgrade, rollback and upgrade again in a single cache per width. Append `-- --webkit` to include installed Playwright WebKit. For a single local check that also runs all data, browser and isolated rules tests, use `npm run test:full` after [setting up the emulator](../../README.md#test-the-firestore-rules). These checks use no production services.
3. After the [v1 freeze and snapshot commit](release-2.0.0.md#h4--authorized-cutover-only), run `npm run release -- 2.0.0 --prepare` to verify the packages offline. The candidate ZIP and manifest are in `release-artifacts/<first 12 commit characters>/`. The previous ZIP, manifest and extracted public site are in `release-artifacts/previous/`. Inspect the candidate digest, public file list and any changes to the frozen inputs, counting policy or export hashes. Never regenerate acceptance hashes merely to silence a failure.

The preview and builder expand `__SITE_VERSION__` in the HTML and contribution script. The packager rebuilds both editions from a separate checkout of HEAD and checks every output digest. The combined AI request takes the version from its script URL. Changing the version requires restarting the preview.

## Publish an approved candidate

For v2.0.0, follow the [service-first rollout](release-2.0.0.md) and check [the hosted service](../../leaderboard/README.md#hosted-service) first. While both editions are paused for the initial launch, run `npm run build && node scripts/check-pages.js --hosted-leaderboard --cutover`. This reads the public boards and checks that v1 matches the pinned snapshot and v2 starts empty. Omit `--cutover` after v2 opens. Verify the endpoint and series in the release manifest. The manual Pages workflow cannot enable or pause submissions.

First merge and push the reviewed revision to master. Keep the Pages source on GitHub Actions and the github-pages environment restricted to master. Full tests run on PRs and master pushes. The manual test trigger is for diagnosis. A successful **push** run for this exact revision is required by both the operator command and the release workflow.

With a clean local master matching GitHub and authorization to publish, run the following with the configured version.

```sh
npm run release -- 2.0.0
```

This command can publish and push an annotated tag. It never pushes master, moves an existing tag, writes to Firestore or calls a model. It uses Git's existing access for tagging. For workflow dispatch use an authenticated GitHub CLI or an environment-provided `GH_TOKEN` or `GITHUB_TOKEN` with repository Actions write and contents read access. Keep credentials out of arguments, files and logs. The [workflow dispatch API](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event) supplies the run ID. The [workflow run checks](https://docs.github.com/en/rest/actions/workflow-runs) use the project, workflow, revision, event, branch and conclusion.

The release workflow rebuilds in a read-only job, verifies the requested SHA-256, and uploads only the selected static site. The separate protected job checks master again just before deployment. Only that job receives Pages write and identity-token permissions. A tag push does not start another full suite.

The local process opens cached sessions, waits for deployment, checks the manifest against the live files and exercises desktop and phone flows. Local JSON records alongside the package contain the digest, file hashes, workflow links, timing, previous version and verification outcome. Review failures before retrying. The annotated tag is created only after successful live checks.

## Manual dispatch and resuming

If no CLI login or token is available, use the signed-in GitHub website. After `--prepare` and green master push CI, use **Actions → Manual Pages release → Run workflow**. Choose master, `candidate` and the exact reviewed candidate ZIP SHA-256. Copy the numeric run ID from the Actions URL. Run `npm run release -- 2.0.0 --resume RUN_ID` to verify and tag. This path never dispatches. A session started after deployment checks same-version reloads. The offline rehearsal checks the cross-version cache transition.

For an interrupted command, inspect Actions before retrying. The normal command reuses a matching in-progress or successful run. If GitHub reports failure, inspect the logs, resolve the cause and explicitly retry the workflow before resuming. A new commit needs new CI and a new digest. A failed live check leaves the version untagged. A local tag left by a failed push may be reused only when it matches the verified revision, digest and workflow. Never force a tag.

For read-only checks without tagging, use `npm run release:verify -- candidate` or `npm run release:verify -- previous` after preparing the packages. Candidate checks compare every displayed row with the same response the browser received. Recovery to v1.9.1 checks the same combined public board through its original client. The local rehearsal substitutes synthetic counts. Live verification permits GET requests under the Pages project and the one pinned leaderboard read. It turns off quiz participation before finishing and rejects any other API requests.

## Recover the previous verified site

Select **Manual Pages release** from master and choose `previous` with the pinned **previous** ZIP SHA-256. Confirm that the tag still points to the reviewed revision. The job checks master CI and reproduces the tagged source using that version's own offline build and packaging scripts. The ZIP must match before extraction and upload. The recovery target cannot be an arbitrary ref, run ID or URL.

After deployment run `npm run release:verify -- previous` and record the workflow and reason for recovery. Leave submissions disabled. Keep both versions' evidence. If the workflow itself is unavailable, preserve the last working deployment and follow the [reviewed source restoration procedure](release-1.6.0.md#release-and-recovery) using the tree and digest pinned in `release.json`. Reconcile unrelated changes in a new reviewed commit. Never revert the database or deploy the original write-enabled quiz.
