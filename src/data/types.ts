export type ExerciseType = 'predict' | 'explain-line' | 'spot-bug' | 'review-diff';

export type StageId = 1 | 2 | 3 | 4 | 5;

export interface GlossaryEntry {
  term: string;
  plain: string;
}

/** One reading exercise. Stored as JSON so new ones can be added without touching the app. */
export interface Exercise {
  id: string;
  type: ExerciseType;
  stage: StageId;
  /** Ideas this question practices, such as "const" or "filter". */
  concepts: string[];
  code: string;
  /** 1-based line number, as a string key in JSON, to a plain-English note. */
  lineAnnotations?: Record<string, string>;
  /** The code before the change. `code` is the code after. Used by review-diff. */
  diffBefore?: string;
  question: string;
  choices: string[];
  /** Must match one of `choices` exactly. */
  answer: string;
  explanation: string;
  glossary?: GlossaryEntry[];
  /** Where the snippet came from, when it is from a real project. */
  source?: string;
}

export interface ConceptProgress {
  concept: string;
  timesCorrect: number;
  timesIncorrect: number;
  lastSeen: number;
  nextReview: number;
  /** SM-2-style ease. Starts at 2.5. */
  ease: number;
  intervalDays: number;
}

export interface ExerciseResult {
  exerciseId: string;
  correct: boolean;
  at: number;
}

export interface ProgressState {
  concepts: Record<string, ConceptProgress>;
  results: ExerciseResult[];
  customExercises: Exercise[];
}
