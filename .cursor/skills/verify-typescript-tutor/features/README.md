# TypeScript Tutor verification map

This directory is the maintained source for verifying the user-facing behavior of TypeScript Tutor. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `tutor-verify launch` so the stage list is on screen. See the skill's Launch section for the install and the exact command.
- Leave `TUTOR_VERIFY_RUN` unset only when nothing else is using the `default` run. Parallel runs need different ids.
- The fresh browser profile has no saved answers and no imported snippets. Stages 3, 4, and 5 show `Not in this version. Stages 1 and 2 come first.` and have no Start button.
- Run `tutor-verify doctor` and require `doctor: ok`, the URL ending in `/typescript-tutor/`, and `overlay: none`.
- Never drive an instance that this verification run did not start. Port 5173 is the human dev server.

## Driving conventions

- `tutor-verify` means `node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs`, run from the repo root. Arguments and quotes in the feature files are literal.
- Start every recipe from the baseline state unless its preconditions say otherwise.
- Prefer the roles and accessible names in the commands. Pass `--card` whenever the control is a stage's Start button. Two Start buttons are on the stage list.
- The phone viewport is 390×844 unless the recipe changes it.
- Restore a clean profile by launching a new run id, or by completing the reset steps in the progress recipe. Do not delete proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof is an ARIA snapshot and a full-page screenshot. The snapshot header includes the document title `TypeScript Tutor` and the run URL. The stage-list screenshot shows the brand `TypeScript Tutor` on screen.
- Mutation proof for an answer is the feedback status plus the Progress sentence plus `tutor-verify browser storage`.
- Record the feature id and the entry point with every artifact path.
- Report an unreachable path with the command you ran and the unmet precondition. A session that does not draw an explain-a-line question has not verified that tap. Say so. Do not claim it passed through a different question type.

## Feature entry contract

Each feature file starts with an H1 and one paragraph, then exactly these H2 sections, in order:

1. `Sub-features`
2. `How to get to it (user POV)`
3. `Driving it with tutor-verify`
4. `Gotchas`

## Features

- [Practice session](./practice-session.md) covers the stage list, both open stages, a correct answer, a wrong answer, and the saved-answer screen.
- [Session results](./session-results.md) covers finishing five Basics questions, the score, and starting another set.
- [Progress](./progress.md) covers the empty state, a saved answer, canceling a reset, and erasing this device's progress.
- [Import snippets](./import-snippets.md) covers the starter download, importing a stage 3 snippet, unlocking that stage, and removing the snippet.
