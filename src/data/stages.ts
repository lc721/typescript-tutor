import type { Exercise, StageId } from './types.ts';

export interface StageInfo {
  id: StageId;
  title: string;
  summary: string;
  /** Built-in stages 1 and 2 are open. Later stages open when imported exercises exist. */
  builtIn: boolean;
}

export const STAGES: readonly StageInfo[] = [
  {
    id: 1,
    title: 'Basics',
    summary: 'const and let, functions, and type labels like : string, : number, and : boolean.',
    builtIn: true,
  },
  {
    id: 2,
    title: 'Data and decisions',
    summary: 'Objects, arrays, if, loops, and .map() / .filter().',
    builtIn: true,
  },
  {
    id: 3,
    title: 'Web apps',
    summary: 'React components, props (the inputs a component receives), state, and how a page loads data.',
    builtIn: false,
  },
  {
    id: 4,
    title: 'Reviewing agent code',
    summary: 'Read a diff, the lines added and removed, and spot unneeded changes, wrong assumptions, and likely bugs.',
    builtIn: false,
  },
  {
    id: 5,
    title: 'Mobile',
    summary: 'A React Native or Expo screen, and how it resembles the web code.',
    builtIn: false,
  },
];

export function stageIsOpen(stage: StageInfo, exercises: readonly Exercise[]): boolean {
  if (stage.builtIn) return true;
  return exercises.some((exercise) => exercise.stage === stage.id);
}

export const TYPE_LABELS: Record<Exercise['type'], string> = {
  predict: 'Predict',
  'explain-line': 'Explain a line',
  'spot-bug': 'Spot the bug',
  'review-diff': 'Review the diff',
};
