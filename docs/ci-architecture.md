# CI architecture

## CI and deployment checklist

Follow phases A–K from any coding tool. The [project instructions](../AGENTS.md) are shared by Codex, Claude Code, Gemini, Cursor, GitHub Copilot and other compatible tools. The [CI workflow](../.github/workflows/ci.yml) and [Pages workflow](../.github/workflows/pages.yml) run on GitHub regardless of which editor made the change.

| Phase | What to verify |
| --- | --- |
| A | **Checkout recovery.** Both workflows limit checkout to four minutes. If a transfer stalls below 1 KiB/s for 45 seconds, Git aborts it so checkout can retry. For a persistent failure, inspect the last step before rerunning the affected job. A checkout failure leaves the test unverified. |
| B | **Desktop gameplay.** Four independent shards share the desktop `@quick` tests. Check each shard and its trace on failure. |
| C | **Mobile gameplay.** Two independent shards cover mobile `@quick` tests. Both platforms use one worker per runner. Verify the three critical rendering views and mobile startup memory as well. |
| D | **Build and merge verification.** PR browsers test one shared build. On main, [reuse](#reusing-verified-browser-results-on-main) requires the same tree, ordered parents, built files and a successful PR attempt. Pages builds separately on main or manual dispatch. |
| E | **Change detection.** Review the [entire diff](#which-changes-need-a-browser). Eligible guides and standalone unit specs can skip browsers. Lint, unit tests, production build and both startup size checks still run. |
| F | **Full regression.** Nightly and manual runs cover all gameplay tests, every render view and four memory suites. |
| G | **Balance full runs.** Playwright discovers tests automatically. Duration estimates distribute the work across the existing eight desktop and two mobile runners. Keep everyday commands unchanged. |
| H | **Verify coverage.** Each runner checks its plan against discovery and asks Playwright to list its actual selection before running. Investigate any missing, extra, duplicate or empty selection. |
| I | **Check render stability.** Review any unsettled view in the job summary and inspect its readiness and samples in the report. Keep all performance limits in force. |
| J | **Installed app.** Nightly, manual and same-repository [full regression PRs](#full-release-checks-on-a-pull-request) run the same installed Chromium test. Check standalone mode, field registrations, workshop and cookbook. |
| K | **Review trends.** Open Full regression trends in the Actions summary. Compare like runs and inspect the affected test reports before changing any limit. Missing history never changes a test result. |

### Before opening a PR

Compare with the latest target and run the [required checks](../AGENTS.md#checks-before-you-finish). State the scope, test evidence and any device checks still needed. For a full PR run, put `[full regression]` in the PR body before opening or pushing the next commit. Editing the description alone does not trigger CI.

### Before merging

1. Verify the current base, PR head and mergeability. If the target moved, integrate or retest against the latest target. Verify the resulting revision again.
2. Check the exact head's CI run. A routine browser run needs eleven passing jobs, including `check`, all six smoke shards, three render checks and startup memory. For a Phase E exception, confirm the reason in the job summary. Include any requested extended checks. Investigate failures and cancellations before merging.
3. Merge the verified revision using the expected head SHA where supported. Keep the performance limits and test coverage intact.

### After merging

Confirm the merge landed on the target. For main, inspect both CI and Pages for the merged SHA. Distinguish fresh browser passes, Phase D reuse with a linked PR run, and Phase E skips. Report deployment separately, including any pending, failed or superseded runs. A green PR alone does not establish that Pages deployed.

### When changing this framework

Update this checklist, the [index](README.md), affected workflows, [result selector](../tools/ci-browser-results.mjs) and tests together as applicable. Keep editor files pointing at the shared rules. Run `node --test tests/unit/agent-docs.test.mjs tests/unit/ci-framework.test.mjs tests/unit/ci-trends.test.mjs tests/unit/ci-browser-results.test.mjs tests/unit/perf-frame-sample.test.mjs`. When changing shards, compare the combined test lists with the unsharded suite. Review any intentional job name changes against required checks in repository settings.

## Full regression maintenance

No extra setup is needed for a new test. The [full smoke planner](../tools/full-smoke.mjs) assigns the longest estimated tests first to the runner with the least work. The [seconds per test](../tools/smoke-seconds.json) come from [run 659](https://github.com/Koktongkt/tiny-planet/actions/runs/52432746080). New or renamed tests default to 180 seconds. Refresh estimates from successful full logs only when the split drifts. Stale entries cannot select tests. No network lookup or extra CI job is needed.

For a coverage mismatch, compare the reported names with `npx playwright test --list --project=desktop` or its mobile equivalent. Check title collisions and filters before rerunning. The matrix test checks every runner number. The planner checks selection, while the browser jobs establish whether those tests passed.

The render budget waits for each frame to be drawn before the next one starts (`drawEachFrame` in [`frame-sample.mjs`](../tests/perf/frame-sample.mjs)). Without that, a runner could queue 30 to 60 frames a second against about one drawn, then freeze for minutes: the cause of `1/5 rendered frames` and of a villager queue that never finished (PR #305).

For an unsettled view, inspect `stability` in `perf-report.json`. Desktop outdoor checks wait for ground, shore and the villager queue before starting the stability window. A stalled load fails after 35 minutes. Allow six minutes for the first five rendered frames after the last bake. Keep those frames in the stability sample and fail if they never arrive. The sun refreshes cached shadows every fifth frame, so these views compare six consecutive rolling five-frame medians within 2% for both counters. The last raw cycle remains in the report. Indoor and mobile checks use six loaded polls. A 180-second stability timeout retains a warning. All views still measure a fresh five rendered frames against the same budgets.

For the mobile garden test, wait for the garden hook and world commit before positioning the player. Use Pip’s side-yard spawn to keep random garden collisions out of the setup while keeping actor physics active. Verify both plot zero's Plant action and the visible Seed Packet button. Keep frame-based waits bounded and inspect the trace before changing a timeout.

### Reading the trend table

The [reporter](../tools/ci-trends.mjs) runs once after the full suites, without starting a browser or rebuilding. It shows the current run and up to six earlier scheduled runs, newest first. Only scheduled runs contribute history. The first run starts the table. Each `ci-trends-<attempt>` JSON artifact lasts 30 days. History is optional and read-only. Ordinary PRs and main pushes have no reporting job to run.

Minutes span the first job start through the last completed test job, including waits between jobs. Compare nightly runs with one another. A full PR also runs the quick jobs. Peak heap is the highest reading across all four suites. Settled heap is the startup reading after collection. Calls and triangles are separate maxima per device. Check the original view reports for unsettled samples. A dash means missing data, including missing reports on partial reruns. The table is informational. Use the individual job results for merge decisions.

## What takes time?

On PR #287 the five desktop gameplay tests took 20.3 minutes on one software-rendering runner. The whole check took about 23 minutes. The same tests now run on four independent desktop runners. The three mobile tests run on two. GitHub queue times and the slowest browser job determine elapsed time. More runners can increase total billed minutes.

Measured from the first CI job start to the last finish, excluding queue time before the first runner and the separate Pages workflow. [PR #287](https://github.com/Koktongkt/tiny-planet/actions/runs/52337171875) took 22m 59s across seven jobs. The [first split run](https://github.com/Koktongkt/tiny-planet/actions/runs/52417248700) took 10m 51s across eleven jobs. Total CI job time went from about 53 to 56 minutes. Both runs passed all eight quick cases. The commits and runner speeds differ, so use this comparison as a guide.

## Checks and triggers

| Job | PR / push to main | Nightly / manual |
|---|---|---|
| `check`: lint, all unit tests, build, startup gzip budget | Yes | Yes |
| Essential smoke (4 desktop and 2 mobile shards) | Eight `@quick` tests | Covered by full smoke |
| Critical rendering (one runner per view) | Desktop Home, desktop Village, mobile Home | Covered by full rendering |
| Mobile memory (one runner per suite) | Startup | Startup, journey, regions and lifecycle |
| Full smoke (8 desktop shards, 2 mobile shards) | No | Every smoke test |
| Full rendering (five desktop runners and one mobile runner) | No | All nine budget views |
| Installed collections and stations | Extended PR only | Yes |
| Full regression trends | Extended PR only | Yes |

### Which changes need a browser?

**CI Phase E** applies across coding tools. Every PR and push to `main` runs lint, all unit tests, the production build and the startup size check. On same-repository PRs into `main` and pushes to `main`, Phase E skips browser jobs when the entire change qualifies under the [path rules](../tools/ci-browser-results.mjs). No special label or commit message is needed.

| Changed paths | Phase E decision |
| --- | --- |
| Root Markdown such as `AGENTS.md` or `README.md`, or Markdown anywhere under `docs/` | Four checks suffice |
| Standalone `tests/unit/*.test.mjs` files, alone or together with eligible Markdown | Four checks suffice |
| Any other path, including `src/README.md`, editor configuration, shared test helpers, fixtures, smoke specs, game assets or workflows | Keep browser checks |

Compare the full change with the target, including both paths of renames. Eligible names use ASCII letters, digits, dots, underscores and hyphens. For example, editing `docs/meadow.md` and `tests/unit/meadow-animals.test.mjs` together qualifies. Adding a change to `src/world/MeadowLife.jsx` requires browser checks.

The event base must be the first parent of the checked-out commit. Empty, forced or uncertain comparisons do not qualify. A same-repository PR requesting `[full regression]` runs the full suite even for eligible paths. Scheduled and manual checks remain comprehensive. See the [selector tests](../tests/unit/ci-browser-results.test.mjs) and the `check` job summary for the decision.

### Reusing verified browser results on main

[The reuse check](../tools/ci-browser-results.mjs) skips repeat browser work only for a normal two-parent merge of a verified same-repository PR into main.

1. Read the Git tree and both ordered parents directly from the shallow checkout. Fingerprint them together with the paths and bytes under `dist/`. Store this proof and run attempt in the startup report artifact name for seven days.
2. On main, require the previous main tip as first parent. Look up the most recent CI pull request run on the second parent. Require the same repository, a successful run, the matching unexpired proof and all eleven successful jobs from that attempt. Only metadata is read. The job summary links to the reused run.
3. Direct pushes, squash merges, a changed base or build, missing jobs, API errors and uncertain evidence run browser checks again. Manual and scheduled checks always exercise the full suite. Keep `required` and the workflow matrix in sync when changing job names or counts.

A PR builds once in CI. Pages runs on main and manual requests, with a fresh build and its own deployment permissions. No PR artifact is deployed.

Nightly CI is scheduled at 03:17 Singapore time (19:17 UTC); actual start may be delayed. To test a branch comprehensively, use Actions → CI → Run workflow and select that branch. For major rendering, character, save or gameplay changes, run full regression before merging rather than relying exclusively on the routine PR subset.

## Implementation details

- The `check` job retains its name, builds once and uploads `ci-build` when browser jobs are needed. Browser jobs download that same artifact rather than rebuilding or using a live deployment.
- Checkout has a four-minute limit. Git aborts an HTTPS transfer that stays below 1 KiB/s for 45 seconds so checkout can retry. A persistent checkout failure fails the job.
- Each browser job gets a separate GitHub runner and its own preview server. Chromium is cached by OS, architecture and npm lockfile; system libraries are installed on each fresh runner.
- Smoke shards use Playwright's `--fully-parallel` test-level distribution with **one worker per machine**, preserving existing assertions and retry/timeouts. `fail-fast: false` keeps independent jobs running after another fails.
- `@quick` tags live on representative tests: startup readiness, villager paths, desktop walking and gathering, train travel, indoor and outdoor touch movement and mobile dialogue. All tests remain in `tests/smoke` and run in full regression. Add a tag only if a new test is an essential, reasonably short end-to-end check.
- `--startup-only` independently checks the world entry (180 KiB target, fails above 200 KiB) and the [garden worker path](../tests/perf/garden-budget.mjs) (350 KiB target, fails above 365 KiB). It follows the shipped driver, worker, scene and static imports, counting each file once. A missing or ambiguous dependency fails the check. Per-file compressed sizes appear in `perf-report.json`. This runs without launching Chromium; `--only DEVICE --view NAME` selects a specific rendering scenario. Invalid device/view combinations fail instead of silently measuring nothing. Default `npm run perf:budget` still runs all views. Mobile Village warns above 1,500,000 triangles and fails above 1,600,000. The explicit `failTris` ceiling includes all headroom. Other views retain the standard tolerance. Draw calls, triangles and JS time are the median of 5 rendered frames, with a 90s safety timeout so a hung page still fails.
- Every render job publishes a table to its summary. Report artifacts, failed Playwright traces and preview logs are named per job and kept for seven days.
- If branch protection is later configured, include `check`, all six Essential smoke checks, all three Critical performance checks and `Mobile memory (startup)`. The extended suites only run overnight or on request. The CI workflow leaves branch protection and deployment settings unchanged.

## Mobile memory checks

The [A–D memory checklist](memory-framework.md#memory-checklist) links to the budgets, reference measurements and physical iPhone checks. Each suite uses a separate Chromium process with the same `ci-build` artifact. The existing render and gameplay checks run independently. A memory failure leaves the other jobs running.

| Suite | What it checks |
| --- | --- |
| `startup` | Load a fresh copy of a save, tap Continue and check the room, first exit and settled outdoor world. A second load reads what is kept at Continue. |
| `journey` | Traverse the island and exercise travel, camera, environmental changes and resume. |
| `regions` | Track WebGL buffer allocations and releases across two laps, compare fixed village and home views and return indoors. |
| `lifecycle` | Check retained memory after repeated changes of outfit, photo capture, sailing and returning indoors. |

Open the job summary for the comparison against the checked-in baseline. The workflow fails if either `summary.md` or `summary.json` is missing. Even after a test failure the runner tries to preserve partial evidence and the preview log. Download `memory-<suite>-<run>.<attempt>-<sha>` within 30 days. Inside the archive, look under `memory-results/<suite>/` for the reports and evidence, alongside a top-level `preview.log`.

For a trend across runs, compare the same suite, browser version, settings and checkpoints. Pass a previous run's extracted `summary.json` to `--baseline` to compare locally. Keep the reference outside the current output directory. The memory jobs read the repository baseline without downloading other runs' reports. Verify reloads, visible pop-in and transition timing separately on iPhone Safari and the installed Home Screen app.

## Commands

```sh
npm ci
npm run lint
npm run test:unit
npm run build
npm run perf:budget -- --startup-only
npx playwright install chromium
npm run test:smoke -- --grep @quick
npm run test:smoke -- --project=desktop --grep @quick --fully-parallel --workers=1 --shard=1/4
# Serve dist separately for render benchmarks:
npx vite preview --port 4173 --strictPort
npm run perf:budget -- http://localhost:4173/ --only mobile --view home
npm run perf:budget -- http://localhost:4173/
npm run perf:memory -- http://localhost:4173/ --suite startup --out memory-results/startup
npm run perf:memory -- http://localhost:4173/ --suite journey --out memory-results/journey
npm run perf:memory -- http://localhost:4173/ --suite regions --out memory-results/regions
npm run perf:memory -- http://localhost:4173/ --suite lifecycle --out memory-results/lifecycle
# Optional comparison with a previous startup artifact extracted into previous/
npm run perf:memory -- http://localhost:4173/ --suite startup --out memory-results/startup --baseline previous/memory-results/startup/summary.json
```

To verify distribution, list the quick tests with `--list`, then repeat that command for every shard. Compare the combined test names with the unsharded list. Every test must appear exactly once.

## Keeping overnight checks current

Use SAVE_VERSION for migrated saves, PROFILES for journal entries and ACTIVE_DIG_SITES for dig locations. Retired site IDs leave holes in existing saves. Exercise each live ID and check the resulting rewards. Wait for the persisted day and gathered item before reloading. Poll state independently of animation frames on software renderers.

Orbit uses a simplified index for dense static meshes and drops the extra folded grass layer. Returning to ground level restores the original geometry. In the forest, visible instances determine the nearest detail tier. Check both device profiles with the existing triangle and draw-call budgets when changing these paths.

### Desktop triangle profiling

For a same-repository PR that needs object-level measurements, include `[render profile]` in its body before opening or pushing. This adds two diagnostic jobs. All normal PR checks and performance gates are unchanged. To reproduce, install the project dependencies and Chromium, then run `node tests/perf/profile-desktop.mjs forest` or `node tests/perf/profile-desktop.mjs orbit` from the project root with port 4184 free.

The profiler builds a separate production bundle with readable component names and a test-only reference to the renderer, villager list and instance batches. It uses the desktop budget URLs, viewport, SwiftShader and the normal stability predicate. Its longer safety deadlines allow slow loads to finish for diagnosis. Never substitute these runs for the performance gates or use their timings to estimate device FPS.

Each `draw-profile-<view>` artifact contains ten consecutive complete frames, including shadow refreshes. For each real draw, the profiler records the change in Three.js counters, component ancestry, instance count, material, actor and pass. Frame totals must match the published counters. Category names are estimates from the component path and batch metadata. Check mixed groups in the raw rows. Outlines and shadow draws are separate columns within each category. Compare ordinary and refresh frames separately.

The draft-only `[keeper review]` marker runs the unmodified desktop Orbit budget and a second browser capture in independent checkouts. Each applies `tests/perf/keeper-review.patch` locally and builds a separate preview. Only the capture preview enables frame readback. Its paired frames reuse the same camera, wind and simulation state. When the original mesh is already active, only one PNG is saved except for the control pairs. Neither job updates the shared build.

### Full release checks on a pull request

Include `[full regression]` in the description of a same-repository PR before opening it or pushing the next commit. This runs all smoke shards, all render views, four mobile memory suites and an installed Chromium app check in addition to ordinary PR checks. Editing the description alone does not start a run. The installation uses a disposable browser profile. The test checks standalone display mode, field registrations and station panels in the production build. Safari and iOS Home Screen checks still require a device.
