# Session results

Finishing a session shows how many of the five answers were right, whether anything needs a redo, and offers another set or a return to the stage list.

## Sub-features

- `results-finish` answers all five Basics questions correctly and reaches Session done.
- `results-score` shows `5 of 5 right` and that nothing needs a redo.
- `results-again` starts another set at 1 of 5.
- `results-home` returns to the stage list.
- `results-explain-line` taps line 1 on any explain-a-line question the set happens to draw.

## How to get to it (user POV)

- Choose Start on the Basics card.
- Answer each question and choose Next, then See results on the last one.
- From Session done, choose Another set, or Back to stages.

## Driving it with tutor-verify

`tutor-verify` means `node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs` from the repo root.

Preconditions:

- `tutor-verify doctor` prints `doctor: ok`.
- The browser is on the stage list. Run `tutor-verify browser goto` if it is not.
- Basics still has at least five exercises, so the set is five questions.

- **Start Basics.** Run `tutor-verify browser click --role button --name "Start" --card "Basics"` and `tutor-verify browser expect --text "1 of 5"`.
- **Finish the set.** Run `tutor-verify browser finish-session`. The command prepares each question, checks the correct choice, and continues. Stdout contains `heading: Session done.`, `lede: 5 of 5 right. Finished answers are saved on this device.`, and `steps: 5`. Each `step:` line includes the exercise id and either `line: tapped` or `line: not-this-question`. If none of the five lines says `line: tapped`, `results-explain-line` was not reached in this set.
- **Score.** Run `tutor-verify browser expect --role heading --name "Session done."`, `tutor-verify browser expect --text "5 of 5 right. Finished answers are saved on this device."`, and `tutor-verify browser expect --text "Nothing in this set needs a redo."`.
- **Stored answers.** Run `tutor-verify browser storage`. `results:` is at least `5`. On a fresh profile it is `5`.
- **Results proof.** Run `tutor-verify browser snapshot --aria --path session-results/done.aria.txt` and `tutor-verify browser screenshot --path session-results/done.png`. Both show `Session done.` and `5 of 5 right`.
- **Another set.** Run `tutor-verify browser click --role button --name "Another set"` and `tutor-verify browser expect --text "1 of 5"`. The previous score is gone and a new question is on screen.
- **Back to stages.** Run `tutor-verify browser click --role button --name "Close"` and `tutor-verify browser expect --role heading --name "Practice reading TypeScript."`.

## Gotchas

- `finish-session` only succeeds if every check says Yes. A wrong lookup fails the journey. Do not lower it to accept `Not quite.`
- The five questions are a shuffle. Different runs print different exercise ids. The score text is the stable proof.
- See results is the dock label only on question 5. Questions 1–4 say Next. The helper waits for one of those two labels.
- Another set builds a new queue. It does not erase saved answers. `results:` stays at least 5 after the new question appears, until that new question is checked.
- Close on question 1 of the new set does not finish it. The stage list returns. Use Close here, not Back to stages. Back to stages is on the Session done screen, which this recipe has already left.
- An explain-a-line tap that fails inside `finish-session` fails the whole set. A set that never draws that type is unfinished coverage, reported from the step lines, not a pass.
