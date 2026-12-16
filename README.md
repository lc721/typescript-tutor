# TypeScript Tutor

A phone-friendly tutor for **reading** TypeScript well enough to review code from Cursor, Claude Code, and other agents. It runs entirely in the browser. There is no account and no server.

**Live:** [lc721.github.io/typescript-tutor](https://lc721.github.io/typescript-tutor/) — tap Share → Add to Home Screen for an app-like experience.

Sessions are five short questions. Progress stays in `localStorage` on this device. Ideas you miss come back at the start of a later session.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. On a phone, use the same Wi-Fi and the network address.

```bash
npm test
npm run build
```

`npm test` checks how a session is built. It does not open the app. To click through a session the way a phone would, use `.cursor/skills/verify-typescript-tutor/SKILL.md`.

## What's in v1

- Stage 1, Basics: `const` and `let`, functions, and type labels such as `: string`.
- Stage 2, Data and decisions: objects, arrays, `if`, loops, `.map()`, `.filter()`, and `.find()`.
- Question types: predict, explain a line (tap a line), spot the bug, and review a diff.
- Stages 3–5 (web apps, reviewing agent diffs as a stage, and mobile) are listed and open once you import exercises for them.
- Many snippets are shortened from [bts-fan-bridge](https://github.com/lc721/bts-fan-bridge). Practice bugs are labeled as practice. They are not claims that the original file is wrong.

## Add exercises

Exercises are JSON. Use **Add snippets** in the app, or edit the built-in files:

- `src/data/exercises/stage1-basics.json`
- `src/data/exercises/stage2-data-decisions.json`

A starter file lives at `examples/import-snippet.json`. The shape:

```json
{
  "id": "unique-id",
  "type": "predict",
  "stage": 1,
  "concepts": ["const"],
  "question": "What does this line do?",
  "code": "const name = 'Ada'",
  "choices": ["It names a string.", "It declares a function."],
  "answer": "It names a string.",
  "explanation": "const creates a name that should not be reassigned."
}
```

`type` is `predict`, `explain-line`, `spot-bug`, or `review-diff`. A diff review also needs `diffBefore` (the old code). An explain-a-line exercise needs `lineAnnotations`, with 1-based line numbers as keys. `answer` must match one choice exactly. Optional fields: `glossary` (`{ "term", "plain" }`) and `source`.
