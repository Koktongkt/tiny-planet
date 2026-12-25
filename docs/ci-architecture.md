# CI architecture

## Why split CI?

The old `check` job ran lint, unit tests, build, nine software-WebGL scene measurements and all 34 Playwright smoke tests sequentially. Browser work frequently took 90–140 minutes on GitHub's CPU-only runners; it blocked useful feedback even after lint and unit tests completed.

## Checks and triggers

| Job | PR / push to main | Nightly / manual |
|---|---|---|
| `check`: lint, all unit tests, build, startup gzip budget | Yes | Yes |
| Essential smoke (one runner per device) | Seven `@quick` tests | Covered by full smoke |
| Critical rendering (one runner per view) | Desktop Home, desktop Village, mobile Home | Covered by full rendering |
| Mobile memory (one runner per suite) | Startup | Startup, journey, regions and lifecycle |
| Full smoke (8 desktop shards, 2 mobile shards) | No | Every smoke test |
| Full rendering (one runner per device) | No | All nine budget views |

The fast check should typically finish in 1–3 minutes. The PR browser checks target 5–15 minutes of elapsed time, depending on runner speed, availability and retries. Full regression targets roughly 20–60 minutes with enough parallel runners, rather than serially waiting for the entire suite. These are estimates, not measured post-change durations or guaranteed limits. Parallel jobs may use more total runner minutes, and GitHub scheduling delays may extend wall-clock time.

Nightly CI is scheduled at 03:17 Singapore time (19:17 UTC); actual start may be delayed. To test a branch comprehensively, use Actions → CI → Run workflow and select that branch. For major rendering, character, save or gameplay changes, run full regression before merging rather than relying exclusively on the routine PR subset. The schedule and manual workflow will be available once the workflow is on `main`.

## Implementation details

- The `check` job retains its name, builds once and uploads `ci-build`. Browser jobs download that same artifact rather than rebuilding or using a live deployment.
- Each browser job gets a separate GitHub runner and its own preview server. Chromium is cached by OS, architecture and npm lockfile; system libraries are installed on each fresh runner.
- Smoke shards use Playwright's `--fully-parallel` test-level distribution with **one worker per machine**, preserving existing assertions and retry/timeouts. `fail-fast: false` keeps independent jobs running after another fails.
- `@quick` tags live on representative tests: startup readiness, villager paths, desktop walking and gathering, indoor and outdoor touch movement and mobile dialogue. All tests remain in `tests/smoke` and run in full regression. Add a tag only if a new test is an essential, reasonably short end-to-end check.
- `--startup-only` enforces the existing gzip budget without launching Chromium; `--only DEVICE --view NAME` selects a specific rendering scenario. Invalid device/view combinations fail instead of silently measuring nothing. Default `npm run perf:budget` still runs all views. All cap values, tolerances, scene readiness logic and render settings are unchanged. Draw calls, triangles and JS time are the median of 5 rendered frames, with a 90s safety timeout so a hung page still fails.
- Every render job publishes a table to its summary. Report artifacts, failed Playwright traces and preview logs are named per job and kept for seven days. The deploy workflow is unchanged.
- If branch protection is later configured, include `check`, both Essential smoke checks, all three Critical performance checks and `Mobile memory (startup)`. The extended suites only run overnight or on request. The CI workflow leaves branch protection and deployment settings unchanged.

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
npm run test:smoke -- --project=desktop --fully-parallel --shard=1/4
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

The split does not optimize game rendering or remove the existing triangle-budget failures. Those require separate fixes. Further work can improve deterministic scene readiness and move more pure gameplay assertions into fast unit tests without weakening production-render coverage.

## Keeping overnight checks current

Use SAVE_VERSION for migrated saves, PROFILES for journal entries and ACTIVE_DIG_SITES for dig locations. Retired site IDs leave holes in existing saves. Exercise each live ID and check the resulting rewards. Wait for the persisted day and gathered item before reloading. Poll state independently of animation frames on software renderers.

Orbit uses a simplified index for dense static meshes and drops the extra folded grass layer. Returning to ground level restores the original geometry. In the forest, visible instances determine the nearest detail tier. Check both device profiles with the existing triangle and draw-call budgets when changing these paths.

### Full release checks on a pull request

Include `[full regression]` in the description of a same-repository PR before opening it or pushing the next commit. This runs all smoke shards, all render views, four mobile memory suites and an installed Chromium app check in addition to ordinary PR checks. Editing the description alone does not start a run. The installation uses a disposable browser profile. The test checks standalone display mode, field registrations and station panels in the production build. Safari and iOS Home Screen checks still require a device.
