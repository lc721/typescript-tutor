import type { Exercise, ExerciseType, GlossaryEntry, StageId } from './types.ts';

const TYPES: readonly ExerciseType[] = ['predict', 'explain-line', 'spot-bug', 'review-diff'];

export interface ParseResult {
  exercises: Exercise[];
  errors: string[];
}

export function parseExerciseFile(input: unknown, existingIds: Set<string>): ParseResult {
  if (input === null || input === undefined) {
    return { exercises: [], errors: ['The file is empty.'] };
  }

  const items = Array.isArray(input) ? input : [input];
  if (items.length === 0) {
    return { exercises: [], errors: ['The file has no exercises. Put one exercise, or a list of them, in the JSON.'] };
  }

  const errors: string[] = [];
  const exercises: Exercise[] = [];
  const seen = new Set(existingIds);

  items.forEach((item, index) => {
    const parsed = parseOne(item, index, seen);
    if (typeof parsed === 'string') {
      errors.push(parsed);
      return;
    }
    seen.add(parsed.id);
    exercises.push(parsed);
  });

  if (errors.length > 0) {
    return { exercises: [], errors };
  }
  return { exercises, errors: [] };
}

export function isExercise(value: unknown): value is Exercise {
  return typeof parseOne(value, 0, new Set()) !== 'string';
}

function parseOne(item: unknown, index: number, seen: Set<string>): Exercise | string {
  const label = `Exercise ${index + 1}`;
  if (item === null || typeof item !== 'object' || Array.isArray(item)) {
    return `${label} is not an object.`;
  }
  const record = item as Record<string, unknown>;

  const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : newId();
  if (seen.has(id)) {
    return `${label} uses the id "${id}", which is already in the tutor.`;
  }

  if (!isType(record.type)) {
    return `${label} needs a type: predict, explain-line, spot-bug, or review-diff.`;
  }
  if (!isStage(record.stage)) {
    return `${label} needs a stage from 1 to 5.`;
  }

  const concepts = stringList(record.concepts);
  if (!concepts || concepts.length === 0) {
    return `${label} needs a concepts list, such as ["const"].`;
  }

  if (typeof record.code !== 'string' || record.code.trim() === '') {
    return `${label} needs a code snippet.`;
  }
  if (typeof record.question !== 'string' || record.question.trim() === '') {
    return `${label} needs a question.`;
  }

  const choices = stringList(record.choices);
  if (!choices || choices.length < 2) {
    return `${label} needs at least two choices.`;
  }
  if (typeof record.answer !== 'string' || !choices.includes(record.answer)) {
    return `${label} has an answer that is not one of its choices. The answer must match a choice exactly.`;
  }
  if (typeof record.explanation !== 'string' || record.explanation.trim() === '') {
    return `${label} needs an explanation.`;
  }

  const exercise: Exercise = {
    id,
    type: record.type,
    stage: record.stage,
    concepts,
    code: record.code.replace(/^\n/, '').replace(/\s+$/, ''),
    question: record.question.trim(),
    choices,
    answer: record.answer,
    explanation: record.explanation.trim(),
  };

  if (record.type === 'review-diff') {
    if (typeof record.diffBefore !== 'string' || record.diffBefore.trim() === '') {
      return `${label} is a diff review, so it needs diffBefore: the code before the change.`;
    }
    exercise.diffBefore = record.diffBefore.replace(/^\n/, '').replace(/\s+$/, '');
  } else if (typeof record.diffBefore === 'string') {
    exercise.diffBefore = record.diffBefore;
  }

  if (record.lineAnnotations !== undefined) {
    const notes = parseAnnotations(record.lineAnnotations);
    if (!notes) return `${label} has line notes that are not text.`;
    exercise.lineAnnotations = notes;
  }
  if (record.type === 'explain-line' && Object.keys(exercise.lineAnnotations ?? {}).length === 0) {
    return `${label} asks you to read lines, so it needs lineAnnotations with at least one note.`;
  }

  if (record.glossary !== undefined) {
    const glossary = parseGlossary(record.glossary);
    if (!glossary) return `${label} has a glossary entry that is missing a term or a plain-language meaning.`;
    exercise.glossary = glossary;
  }

  if (typeof record.source === 'string' && record.source.trim()) {
    exercise.source = record.source.trim();
  }

  return exercise;
}

function parseAnnotations(value: unknown): Record<string, string> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  const notes: Record<string, string> = {};
  for (const [key, note] of Object.entries(value)) {
    if (typeof note !== 'string' || note.trim() === '') return null;
    notes[key] = note.trim();
  }
  return notes;
}

function parseGlossary(value: unknown): GlossaryEntry[] | null {
  if (!Array.isArray(value)) return null;
  const entries: GlossaryEntry[] = [];
  for (const entry of value) {
    if (entry === null || typeof entry !== 'object') return null;
    const record = entry as Record<string, unknown>;
    if (typeof record.term !== 'string' || typeof record.plain !== 'string') return null;
    if (!record.term.trim() || !record.plain.trim()) return null;
    entries.push({ term: record.term.trim(), plain: record.plain.trim() });
  }
  return entries;
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string' || entry.trim() === '') return null;
    items.push(entry);
  }
  return items;
}

function isType(value: unknown): value is ExerciseType {
  return typeof value === 'string' && TYPES.includes(value as ExerciseType);
}

function isStage(value: unknown): value is StageId {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function newId(): string {
  return `custom-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 8)}`;
}
