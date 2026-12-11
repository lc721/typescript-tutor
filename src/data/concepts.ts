/** Plain names for the progress screen. The id stays stable in saved progress. */
export const CONCEPT_LABELS: Record<string, string> = {
  const: 'const',
  let: 'let',
  function: 'functions',
  'arrow-function': 'arrow functions',
  'type-annotation': 'type labels',
  string: 'string',
  number: 'number',
  boolean: 'boolean',
  'return-type': 'return types',
  'template-literal': 'template literals',
  parameter: 'parameters',
  object: 'objects',
  array: 'arrays',
  optional: 'optional properties',
  if: 'if',
  ternary: 'ternary (?:)',
  map: '.map()',
  filter: '.filter()',
  find: '.find()',
  destructuring: 'destructuring',
  spread: 'spread (...)',
  loop: 'loops',
};

export function conceptLabel(concept: string): string {
  return CONCEPT_LABELS[concept] ?? concept.replaceAll('-', ' ');
}
