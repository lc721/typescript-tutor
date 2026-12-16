# Progress

Progress shows how many answers are saved on this device, which ideas have been seen, and can erase that saved state after a confirmation.

## Sub-features

- `progress-empty` shows the empty copy before any answer.
- `progress-saved` shows one saved answer and a Steady idea after a correct check.
- `progress-cancel` leaves the saved answer in place when reset is canceled.
- `progress-reset` erases answers after `Yes, erase it` and returns to the empty copy.

## How to get to it (user POV)

- Choose Progress on the stage list.
- Choose Back to return to the stage list.
- Choose Reset progress, then Cancel, or Yes, erase it.

## Driving it with tutor-verify

`tutor-verify` means `node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs` from the repo root.

Preconditions:

- `tutor-verify doctor` prints `doctor: ok`.
- The profile has no saved answers and no imported snippets. `tutor-verify browser storage` prints `results: 0` and `custom: 0`.

- **Empty state.** Run `tutor-verify browser goto`, `tutor-verify browser click --role button --name "Progress"`, and `tutor-verify browser expect --text "No answers yet. A session is about five minutes. A different phone will not see this."`. Run `tutor-verify browser screenshot --path progress/empty.png`.
- **Leave and answer one Basics question.** Run `tutor-verify browser click --role button --name "Back"`, `tutor-verify browser click --role button --name "Start" --card "Basics"`, `tutor-verify browser prepare-question`, `tutor-verify browser answer`, `tutor-verify browser click --role button --name "Check"`, and `tutor-verify browser expect --role status --text "Yes."`.
- **Saved state.** Run `tutor-verify browser click --role button --name "Close"`, `tutor-verify browser click --role button --name "Progress"`, and `tutor-verify browser expect --text "1 answer saved on this device. A different phone will not see this."`. Run `tutor-verify browser expect --text "Steady"` and `tutor-verify browser expect --text "1 right, 0 missed"`. Run `tutor-verify browser snapshot --aria --path progress/saved.aria.txt` and `tutor-verify browser screenshot --path progress/saved.png`.
- **Cancel reset.** Run `tutor-verify browser click --role button --name "Reset progress"` and `tutor-verify browser expect --text "Erase saved answers and imported snippets on this device?"`. Run `tutor-verify browser click --role button --name "Cancel"` and `tutor-verify browser expect --text "1 answer saved on this device. A different phone will not see this."`.
- **Erase.** Run `tutor-verify browser click --role button --name "Reset progress"`, `tutor-verify browser click --role button --name "Yes, erase it"`, and `tutor-verify browser expect --text "No answers yet. A session is about five minutes. A different phone will not see this."`. Run `tutor-verify browser storage` and require `results: 0` and `custom: 0`.
- **Empty again.** Run `tutor-verify browser screenshot --path progress/reset.png` and `tutor-verify browser click --role button --name "Back"`. The stage list heading is `Practice reading TypeScript.`

## Gotchas

- The empty sentence and the saved sentence are one paragraph. The second sentence is `A different phone will not see this.` Expect the whole paragraph.
- `Steady` is the DOM text. CSS draws it in capitals. Do not expect the word `STEADY`.
- `1 right, 0 missed` appears on each concept the correct answer taught. One Basics question can mark more than one concept. The count is still one saved answer.
- Cancel must be proved before the erase. After `Yes, erase it` there is no saved answer left to cancel.
- Reset also deletes imported snippets. This recipe starts with none, so `custom: 0` stays `0`. The import recipe covers removing a snippet on purpose.
- Reset progress is not on the stage list. It is only on the Progress screen.
