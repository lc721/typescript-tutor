import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseExerciseFile } from '../data/parseExercises.ts';
import type { Exercise } from '../data/types.ts';
import { orderedChoices } from './choices.ts';
import { diffLines } from './diffLines.ts';
import { buildSession } from './session.ts';
import { DAY_MS, recordConcept } from './spacedRepetition.ts';

function readExercises(relativePath: string): unknown {
  const url = new URL(relativePath, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8')) as unknown;
}

function loadBuiltIns(): Exercise[] {
  const stage1 = parseExerciseFile(readExercises('../data/exercises/stage1-basics.json'), new Set());
  assert.deepEqual(stage1.errors, []);
  const ids = new Set(stage1.exercises.map((exercise) => exercise.id));
  const stage2 = parseExerciseFile(readExercises('../data/exercises/stage2-data-decisions.json'), ids);
  assert.deepEqual(stage2.errors, []);
  return [...stage1.exercises, ...stage2.exercises];
}

function exercise(partial: Pick<Exercise, 'id' | 'concepts'> & Partial<Exercise>): Exercise {
  return {
    type: 'predict',
    stage: 1,
    code: 'const a = 1',
    question: 'What is a?',
    choices: ['1', '2'],
    answer: '1',
    explanation: 'a is 1.',
    ...partial,
  };
}

test('stages 1 and 2 each have at least 10 exercises', () => {
  const exercises = loadBuiltIns();
  const stage1 = exercises.filter((item) => item.stage === 1);
  const stage2 = exercises.filter((item) => item.stage === 2);
  assert.ok(stage1.length >= 10, `stage 1 has ${stage1.length}`);
  assert.ok(stage2.length >= 10, `stage 2 has ${stage2.length}`);
});

test('built-in exercises are readable and point at real project code', () => {
  const exercises = loadBuiltIns();
  const ids = new Set<string>();
  const types = new Set(exercises.map((item) => item.type));
  assert.ok(types.has('predict'));
  assert.ok(types.has('explain-line'));
  assert.ok(types.has('spot-bug'));
  assert.ok(types.has('review-diff'));

  let fromProject = 0;
  for (const item of exercises) {
    assert.equal(ids.has(item.id), false, item.id);
    ids.add(item.id);
    assert.ok(item.choices.includes(item.answer), item.id);
    assert.ok(item.concepts.length > 0, item.id);
    if (item.source?.includes('bts-fan-bridge')) fromProject += 1;
    if (item.lineAnnotations) {
      const lineCount = item.code.split('\n').length;
      for (const key of Object.keys(item.lineAnnotations)) {
        const line = Number(key);
        assert.ok(line >= 1 && line <= lineCount, `${item.id} line ${key} of ${lineCount}`);
      }
    }
    if (item.type === 'review-diff') {
      assert.ok(item.diffBefore && item.diffBefore !== item.code, item.id);
    }
  }
  assert.ok(fromProject >= 3, `only ${fromProject} exercises cite bts-fan-bridge`);
});

test('a starter import file parses when built-ins are already loaded', () => {
  const existing = new Set(loadBuiltIns().map((item) => item.id));
  const sample = parseExerciseFile(readExercises('../../examples/import-snippet.json'), existing);
  assert.deepEqual(sample.errors, []);
  assert.equal(sample.exercises.length, 1);
});

test('the correct choice is not always listed first', () => {
  const exercises = loadBuiltIns();
  const leading = exercises.filter((item) => orderedChoices(item)[0] === item.answer);
  assert.ok(leading.length < exercises.length);
  assert.deepEqual(orderedChoices(exercises[0]), orderedChoices(exercises[0]));
});

test('parser rejects an answer that is not one of the choices', () => {
  const result = parseExerciseFile(
    {
      id: 'bad',
      type: 'predict',
      stage: 1,
      concepts: ['const'],
      code: 'const a = 1',
      question: 'What is a?',
      choices: ['1', '2'],
      answer: '3',
      explanation: 'Nope.',
    },
    new Set(),
  );
  assert.equal(result.exercises.length, 0);
  assert.ok(result.errors[0]?.includes('answer'));
});

test('a miss is due on the next session, and a correct answer waits', () => {
  const now = 1_700_000_000_000;
  const missed = recordConcept(undefined, 'const', false, now);
  assert.equal(missed.timesIncorrect, 1);
  assert.equal(missed.nextReview, now);

  const learned = recordConcept(undefined, 'let', true, now);
  assert.equal(learned.intervalDays, 1);
  assert.equal(learned.nextReview, now + DAY_MS);

  const again = recordConcept(learned, 'let', true, now + DAY_MS);
  assert.ok(again.intervalDays > learned.intervalDays);
  assert.ok(again.nextReview > learned.nextReview);
});

test('sessions lead with a due miss, then new ideas, and do not repeat an id', () => {
  const now = 1_700_000_000_000;
  const exercises = [
    exercise({ id: 'due', concepts: ['const'] }),
    exercise({ id: 'fresh-1', concepts: ['let'] }),
    exercise({ id: 'fresh-2', concepts: ['function'] }),
    exercise({ id: 'fresh-3', concepts: ['string'] }),
    exercise({ id: 'fresh-4', concepts: ['number'] }),
    exercise({ id: 'fresh-5', concepts: ['boolean'] }),
  ];
  const missed = recordConcept(undefined, 'const', false, now);
  const session = buildSession(exercises, { const: missed }, now, 5, () => 0);
  assert.equal(session.length, 5);
  assert.equal(session[0]?.id, 'due');
  assert.equal(new Set(session.map((item) => item.id)).size, 5);
  assert.ok(session.slice(1).every((item) => item.id !== 'due'));
});

test('a concept scheduled for later does not jump ahead of a new one', () => {
  const now = 1_700_000_000_000;
  const later = recordConcept(recordConcept(undefined, 'const', true, now), 'const', true, now);
  const exercises = [
    exercise({ id: 'known', concepts: ['const'] }),
    exercise({ id: 'fresh', concepts: ['let'] }),
  ];
  const session = buildSession(exercises, { const: later }, now, 1, () => 0);
  assert.equal(session[0]?.id, 'fresh');
});

test('diffLines marks a replaced line as removed and added', () => {
  const rows = diffLines('a\nb\nc\n', 'a\nx\nc');
  assert.deepEqual(
    rows.map((row) => `${row.kind}:${row.text}`),
    ['same:a', 'del:b', 'add:x', 'same:c'],
  );
});
