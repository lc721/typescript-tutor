# Practice session

A practice session is five questions from one stage. From the stage list the person starts Basics or Data and decisions, reads the snippet, chooses an answer, and checks it. A correct check says Yes. A wrong check says Not quite. Closing the session and opening Progress shows that the answer was saved on this device.

## Sub-features

- `session-home` shows the five stages, with Start only on stages that are open.
- `session-start-basics` opens Basics at question 1 of 5.
- `session-correct` checks the right choice and shows Yes.
- `session-saved` shows that answer on the Progress screen.
- `session-start-data` opens Data and decisions at question 1 of 5.
- `session-miss` checks a wrong choice and shows Not quite.
- `session-explain-line` taps line 1 when the drawn question is explain a line.

## How to get to it (user POV)

- Open the app. The first screen is the stage list.
- Choose Start on the Basics card.
- Choose Start on the Data and decisions card.
- Stages Web apps, Reviewing agent code, and Mobile have no Start until a snippet for that stage has been imported.

## Driving it with tutor-verify

`tutor-verify` means `node .cursor/skills/verify-typescript-tutor/bin/tutor-verify.mjs` from the repo root.

Preconditions:

- `tutor-verify doctor` prints `doctor: ok` and a URL ending in `/typescript-tutor/`.
- The profile has no saved answers. `tutor-verify browser storage` prints `results: 0`.

- **Stage list.** Reload the list. Run `tutor-verify browser goto`. The heading is `Practice reading TypeScript.` and the brand on screen is `TypeScript Tutor`.
- **Locked stages.** Confirm each later stage has no Start. Run `tutor-verify browser expect --text "Not in this version. Stages 1 and 2 come first." --card "Web apps"`, the same expect with `--card "Reviewing agent code"`, and the same expect with `--card "Mobile"`. Run `tutor-verify browser expect --role button --name "Start" --card "Web apps" --absent`, and the same absent expect for `Reviewing agent code` and `Mobile`.
- **Home proof.** Run `tutor-verify browser snapshot --aria --path practice-session/home.aria.txt` and `tutor-verify browser screenshot --path practice-session/home.png`. The snapshot title is `TypeScript Tutor`, and the picture shows that brand and both Start buttons.
- **Start Basics.** Choose Start on Basics. Run `tutor-verify browser click --role button --name "Start" --card "Basics"`. Run `tutor-verify browser expect --text "1 of 5"`. The dock shows Check, and it is not usable until a choice is selected.
- **Line tap, when this question is explain a line.** Run `tutor-verify browser prepare-question`. If the eyebrow contains explain a line, the command taps `Line 1`, the note `No line selected yet.` disappears, and stdout contains `line: tapped`. Otherwise stdout contains `line: not-this-question`. A `not-this-question` result does not verify `session-explain-line`.
- **Correct answer.** Run `tutor-verify browser answer`, then `tutor-verify browser click --role button --name "Check"`, then `tutor-verify browser expect --role status --text "Yes."`. Stdout from `answer` names the exercise id and the choice that was clicked. The status shows the explanation under Yes.
- **Stored answer.** Run `tutor-verify browser storage`. Stdout contains `results: 1` and `custom: 0`.
- **Feedback proof.** Run `tutor-verify browser snapshot --aria --path practice-session/feedback.aria.txt` and `tutor-verify browser screenshot --path practice-session/feedback.png`. Both show the question, `Yes.`, and `1 of 5`.
- **Progress is the second view.** Choose Close, then Progress. Run `tutor-verify browser click --role button --name "Close"` and `tutor-verify browser click --role button --name "Progress"`. Run `tutor-verify browser expect --text "1 answer saved on this device. A different phone will not see this."`. Run `tutor-verify browser snapshot --aria --path practice-session/saved.aria.txt` and `tutor-verify browser screenshot --path practice-session/saved.png`.
- **Back, then the other open stage.** Run `tutor-verify browser click --role button --name "Back"`, then `tutor-verify browser click --role button --name "Start" --card "Data and decisions"`, then `tutor-verify browser expect --text "1 of 5"`.
- **Wrong answer on Data and decisions.** Run `tutor-verify browser prepare-question`, then `tutor-verify browser miss`, then `tutor-verify browser click --role button --name "Check"`, then `tutor-verify browser expect --role status --text "Not quite."`. Run `tutor-verify browser storage` and require `results: 2`.
- **Miss proof.** Run `tutor-verify browser screenshot --path practice-session/miss.png`. The picture shows `Not quite.` and `1 of 5` on Data and decisions.
- **Return home.** Run `tutor-verify browser click --role button --name "Close"` and `tutor-verify browser expect --role heading --name "Practice reading TypeScript."`.

## Gotchas

- Two buttons are named Start. A click without `--card` matches both and fails. Always pass the stage heading.
- `browser goto` in the middle of a question returns to the stage list. The answer is only stored after Check. Go to Progress to see it. Do not reload between `answer` and `Check`.
- The question is chosen at random. Assert `1 of 5`, the feedback word, and the stored count. Do not assert a particular question id unless `browser answer` printed it for this run.
- The eyebrow is rendered in capitals (`BASICS · PREDICT`, `DATA AND DECISIONS · SPOT THE BUG`). `prepare-question` matches explain a line without caring about case. Accessible names for choices stay in the JSON's own casing.
- After Check, the chosen button's accessible name gains `Answer` or `Your pick`. `browser answer` and `browser miss` must run before Check.
- Check does not require a line tap. Still run `prepare-question`, and treat a failure to clear `No line selected yet.` as a failed explain-a-line question.
- The first time a concept appears, Words in this snippet is already open (`Hide words`). Check stays in the bottom dock.
- A miss is stored too. `results: 2` after the Data and decisions check counts the wrong answer. The next fresh session may review that concept. That is the product, not a broken run.
- `1 of 5` is the counter while the stage has at least five exercises. Basics ships 12 and Data and decisions ships 15.
