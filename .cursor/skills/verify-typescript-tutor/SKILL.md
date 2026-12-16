---
name: verify-typescript-tutor
description: Drive TypeScript Tutor in a real phone-sized browser — stage list, a practice session, results, progress, and snippet import — and save proof. Use when a change touches the tutor UI, session flow, progress, or import, or when asked to prove the app works end to end.
---

# Verify TypeScript Tutor

TypeScript Tutor is a phone-first React app. It has no router and no server. The stage list, a session, progress, and import are React state. Saved answers live in `localStorage` under `typescript-tutor-progress-v1`. `npm test` checks session-building functions. It does not open the app. This skill does.

The harness is `tutor-verify`. From the repo root, every command below is:

```bash
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs <arguments>
```

Feature files write that as `tutor-verify <arguments>`. The arguments, quotes, and flags are literal. Set `TUTOR_VERIFY_RUN` when more than one run could exist. The default run id is `default`.

## Launch

Install once. The app and the harness keep separate dependencies. Chromium is downloaded into the Playwright cache, not the repo.

```bash
npm ci
npm install --prefix .cursor/skills/verify-typescript-tutor
npm exec --prefix .cursor/skills/verify-typescript-tutor -- playwright install chromium
```

Start a private instance. This does not attach to a developer's `npm run dev` on port 5173.

```bash
TUTOR_VERIFY_RUN=proof tutor-verify launch
```

`launch` exits 0 only when all of this is true:

- Vite is serving `http://127.0.0.1:<port>/typescript-tutor/` and the HTML title is `TypeScript Tutor`. The port is the first free port from 4173 upward, recorded in the run.
- A headless Chromium is on that URL, at a 390×844 phone viewport, and the heading is `Practice reading TypeScript.`
- The browser profile is empty. Nothing the developer saved in their own browser is visible.

The app is usable at that point: the stage list is on screen, not merely a process listening. A failed launch stops the processes it started. Two runs can exist at once if they use different `TUTOR_VERIFY_RUN` values. Each has its own port, browser, and `localStorage`. Do not drive a run this harness did not start.

Tear down with `tutor-verify cleanup`. Evidence under the artifacts directory is kept.

## Doctor

Run this first whenever a drive looks wrong, and before the first drive of a run.

```bash
tutor-verify doctor
```

`doctor: ok` means the recorded Vite pid is alive, its command line is this run's `vite.js` and port, that pid owns the listening socket, the recorded browser pid is this run's daemon, HTTP still returns the TypeScript Tutor title, the page has no Vite error overlay, and the page has not thrown. It also prints the current heading, so a session in progress still passes. `doctor: fail` prints the reason and the log paths (`vite.log` and `browser.log` inside the run directory). Do not keep clicking after a failure. Fix the cause, or clean up and launch again.

## Drive

Read `features/README.md`, then follow the feature file for the behavior you changed. Drive the entry points that file lists. A pass through one of them does not cover the others.

The browser daemon holds the page. Commands after `launch` talk to that same page, so a session survives from `answer` to `Check`. `tutor-verify browser goto` loads the stage list again. Refreshing drops the in-memory session. Saved answers remain, because they are in `localStorage`.

Stable handles are roles and accessible names already in the app: buttons named `Start`, `Check`, `Next`, `See results`, `Close`, `Progress`, `Add snippets`, `Back`, `Reset progress`, `Yes, erase it`, `Cancel`, `Another set`, `Back to stages`, `Remove`, and `Download a starter file`. Stage cards are scoped with `--card` and the stage's heading (`Basics`, `Data and decisions`, `Web apps`, `Reviewing agent code`, `Mobile`). The answer group is named `Answers`. Explain-a-line rows are buttons named `Line 1`, `Line 2`, and so on. There are no test-only endpoints.

Question order is shuffled when a session starts. `browser answer` reads the heading on screen and clicks the matching choice from the exercise JSON the app ships (`src/data/exercises/*.json`), plus `examples/import-snippet.json`, the fixtures in this skill, and snippets already imported into this profile. `browser miss` clicks a different choice. Neither command types the answer for you or writes `localStorage` itself. If the heading and the JSON disagree, the command fails. Do not click a random choice to force a pass.

`browser prepare-question` taps `Line 1` when the eyebrow says explain a line (the eyebrow is CSS-uppercased, so the screen shows `EXPLAIN A LINE`). For every other type it leaves the page alone and prints `line: not-this-question`.

`browser finish-session` repeats prepare, correct answer, Check, and Next / See results until the heading is `Session done.` One session is five questions when the stage has at least five exercises.

Default viewport is 390×844 with touch. For a desktop layout pass:

```bash
tutor-verify browser viewport --width 1280 --height 800
```

`tutor-verify browser read` prints the title, heading, eyebrow, lede, and feedback. Use it to see where a failed command landed.

## Evidence

Proof is the user action and the state it caused.

- Exercise the screen a person uses. Do not set React state, call `recordAnswer`, or write `localStorage` from the harness.
- After Check, the status region shows `Yes.` or `Not quite.` Capture that screen, then open Progress and read the saved-answer sentence. The status line alone is not the save.
- `tutor-verify browser storage` is a read of `localStorage`. It prints `results:` and `custom:`. Use it beside the Progress screen, not instead of it.
- `tutor-verify browser snapshot --aria --path <file>` writes an accessibility snapshot plus the document title, URL, and viewport. `tutor-verify browser screenshot --path <file>` writes a full-page PNG. Relative paths go under the run's artifacts directory. The command refuses a path outside it.
- Name the feature and the entry point in the path, for example `practice-session/feedback.png`.
- There is no network backend. Import reads a local JSON file through the real file input. The OS file picker cannot be driven headless. `browser upload --file <path>` sets that same input and waits for the notice or the error list.
- A download is the real blob the Download button creates. `browser download` saves it into the artifacts directory. Read the file. Do not assume the button worked because it was clicked.
- The dev server loads Google fonts when the network allows. Ready does not wait for those fonts. A missing font is not a failure. A Vite overlay or a page exception is.

Artifacts live at `/tmp/typescript-tutor-verify/<run-id>/artifacts/`. `tutor-verify paths` prints the directory. `tutor-verify launch` also writes `artifacts/instance.txt` with the run id and URL.

## Cleanup

```bash
tutor-verify cleanup
```

This sends `SIGTERM` only to the Vite and browser pids recorded for this run, and only if their command lines are still `vite.js` and `tutor-verify.mjs daemon`. It does not kill processes by name. It removes the control socket and the run's `state.json`. It leaves the artifacts directory in place, including screenshots, snapshots, and `instance.txt`.

After a failed drive, run cleanup before launching the same run id again, or choose a new `TUTOR_VERIFY_RUN`. Confirm the proof files are still in the artifacts directory after cleanup.

## Helpers

The helper is executable:

```bash
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs launch
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs doctor
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs paths
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs cleanup
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser goto
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser click --role button --name "Start" --card "Basics"
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser expect --role heading --name "Practice reading TypeScript."
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser expect --text "1 of 5"
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser expect --role button --name "Start" --card "Web apps" --absent
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser prepare-question
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser answer
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser miss
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser finish-session
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser upload --file .cursor/skills/verify-typescript-tutor/fixtures/stage3-props.json
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser download --role button --name "Download a starter file" --path import-snippets/starter.json
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser snapshot --aria --path practice-session/feedback.aria.txt
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser screenshot --path practice-session/feedback.png
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser storage
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser read
node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs browser viewport --width 1280 --height 800
```

`browser expect --text` matches the element whose text is exactly that string. Match the whole sentence the app renders, including the second sentence in a lede. `--role` and `--name` are exact accessible names. `--card` limits the search to the stage card with that level-2 heading. `--absent` passes only when the target is not visible.
