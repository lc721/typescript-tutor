import { useCallback, useEffect, useState } from 'react';
import { isExercise } from '../data/parseExercises.ts';
import type { ConceptProgress, Exercise, ExerciseResult, ProgressState } from '../data/types.ts';
import { recordConcept } from '../lib/spacedRepetition.ts';

const STORAGE_KEY = 'typescript-tutor-progress-v1';
const MAX_RESULTS = 200;

function emptyState(): ProgressState {
  return { concepts: {}, results: [], customExercises: [] };
}

function sanitizeConcepts(value: unknown): Record<string, ConceptProgress> {
  if (!value || typeof value !== 'object') return {};
  const result: Record<string, ConceptProgress> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Partial<ConceptProgress>;
    if (typeof record.timesCorrect !== 'number' || typeof record.timesIncorrect !== 'number') continue;
    result[key] = {
      concept: key,
      timesCorrect: record.timesCorrect,
      timesIncorrect: record.timesIncorrect,
      lastSeen: typeof record.lastSeen === 'number' ? record.lastSeen : 0,
      nextReview: typeof record.nextReview === 'number' ? record.nextReview : 0,
      ease: typeof record.ease === 'number' ? record.ease : 2.5,
      intervalDays: typeof record.intervalDays === 'number' ? record.intervalDays : 0,
    };
  }
  return result;
}

function sanitizeResults(value: unknown): ExerciseResult[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ExerciseResult => {
      if (!item || typeof item !== 'object') return false;
      const record = item as Partial<ExerciseResult>;
      return typeof record.exerciseId === 'string' && typeof record.correct === 'boolean' && typeof record.at === 'number';
    })
    .slice(-MAX_RESULTS);
}

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyState();
    const record = parsed as Partial<ProgressState>;
    const custom = Array.isArray(record.customExercises) ? record.customExercises.filter(isExercise) : [];
    return {
      concepts: sanitizeConcepts(record.concepts),
      results: sanitizeResults(record.results),
      customExercises: custom,
    };
  } catch {
    return emptyState();
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private browsing can refuse storage. The session still works until the tab closes.
    }
  }, [state]);

  const recordAnswer = useCallback((exercise: Exercise, correct: boolean) => {
    const now = Date.now();
    setState((previous) => {
      const concepts = { ...previous.concepts };
      for (const concept of exercise.concepts) {
        concepts[concept] = recordConcept(concepts[concept], concept, correct, now);
      }
      const results = [...previous.results, { exerciseId: exercise.id, correct, at: now }].slice(-MAX_RESULTS);
      return { ...previous, concepts, results };
    });
  }, []);

  const addCustomExercises = useCallback((exercises: Exercise[]) => {
    setState((previous) => ({
      ...previous,
      customExercises: [...previous.customExercises, ...exercises],
    }));
  }, []);

  const removeCustomExercise = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      customExercises: previous.customExercises.filter((exercise) => exercise.id !== id),
    }));
  }, []);

  const reset = useCallback(() => {
    setState(emptyState());
  }, []);

  return { state, recordAnswer, addCustomExercises, removeCustomExercise, reset };
}

export type ProgressApi = ReturnType<typeof useProgress>;
