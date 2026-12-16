# Import snippets

Add snippets takes a JSON exercise file, lists what was imported, and opens a later stage when that stage receives an exercise. The person can download a starter file and can remove an imported snippet.

## Sub-features

- `import-open` shows the empty import screen.
- `import-download` saves the starter file the Download button creates.
- `import-add` adds the stage 3 fixture and lists it.
- `import-unlock` shows Start on Web apps after that import.
- `import-remove` removes the snippet and locks Web apps again.

## How to get to it (user POV)

- Choose Add snippets on the stage list.
- Choose Download a starter file.
- Choose a JSON file.
- Choose Remove on an imported snippet.
- Choose Back to return to the stage list.

## Driving it with tutor-verify

`tutor-verify` means `node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs` from the repo root.

Preconditions:

- `tutor-verify doctor` prints `doctor: ok`.
- No imported snippets yet. `tutor-verify browser storage` prints `custom: 0`.
- The fixture file `.cursor/skills/verify-typescript-tutor/fixtures/stage3-props.json` is present. Its id is `verify-stage3-props` and its question is `Verification fixture: what is a prop?`.

- **Open import.** Run `tutor-verify browser goto` and `tutor-verify browser click --role button --name "Add snippets"`. The heading is `Bring in code from a project.` Run `tutor-verify browser expect --text "No imported snippets yet. The starter file is a short question from bts-fan-bridge."`.
- **Download the starter.** Run `tutor-verify browser download --role button --name "Download a starter file" --path import-snippets/starter.json`. Stdout prints `wrote:` under the artifacts directory. The file contains `"id": "custom-example-retry"`. Read it. A click without that file is not proof.
- **Import the stage 3 fixture.** Run `tutor-verify browser upload --file .cursor/skills/verify-typescript-tutor/fixtures/stage3-props.json`. Stdout contains `notice: Added 1 exercise to stage 3. They show up the next time you start that stage.` Run `tutor-verify browser expect --text "Added 1 exercise to stage 3. They show up the next time you start that stage."`, `tutor-verify browser expect --text "Verification fixture: what is a prop?"`, and `tutor-verify browser expect --text "Stage 3 · verify-stage3-props"`. The id is shown in that stage line, not on its own.
- **Import proof.** Run `tutor-verify browser snapshot --aria --path import-snippets/imported.aria.txt` and `tutor-verify browser screenshot --path import-snippets/imported.png`. Run `tutor-verify browser storage` and require `custom: 1`.
- **Stage 3 is open.** Run `tutor-verify browser click --role button --name "Back"` and `tutor-verify browser expect --role button --name "Start" --card "Web apps"`. Run `tutor-verify browser expect --text "Not in this version. Stages 1 and 2 come first." --card "Web apps" --absent`. Run `tutor-verify browser screenshot --path import-snippets/unlocked.png`.
- **Remove it.** Run `tutor-verify browser click --role button --name "Add snippets"` and `tutor-verify browser click --role button --name "Remove"`. Run `tutor-verify browser expect --text "No imported snippets yet. The starter file is a short question from bts-fan-bridge."` and `tutor-verify browser storage`. `custom:` is `0`.
- **Stage 3 is locked again.** Run `tutor-verify browser click --role button --name "Back"`, `tutor-verify browser expect --text "Not in this version. Stages 1 and 2 come first." --card "Web apps"`, and `tutor-verify browser expect --role button --name "Start" --card "Web apps" --absent`.

## Gotchas

- The file input is the control inside the label `Choose a JSON file`. Headless Chromium cannot open the operating-system picker. `browser upload` sets that input, which is the same change the picker would fire. Do not skip the notice.
- Uploading an id that is already built in or already imported shows an error and adds nothing. This recipe uses `verify-stage3-props`, which is not a built-in id. A second upload in the same profile fails until the snippet is removed.
- The notice names the stage numbers in the file. This fixture is stage 3 only. Do not accept a notice for a different stage.
- The imported id is not its own text. The list line reads `Stage 3 · verify-stage3-props`. Expect that whole line.
- Start on Web apps appears after Back, on the stage list, not on the import screen. The empty import copy is not proof that the stage opened.
- Remove deletes the imported exercise. It does not erase answer history. This recipe does not answer the imported question.
- Stages 4 and 5 stay locked. This fixture does not mention them. Do not treat Web apps opening as those stages opening.
- A bad JSON file lists errors and leaves `custom` unchanged. This recipe uses a valid fixture. If the notice is an error list, the journey fails.
