import { useState } from 'react';
import type { GlossaryEntry } from '../data/types.ts';

interface GlossaryProps {
  entries: GlossaryEntry[] | undefined;
  startOpen: boolean;
}

export function Glossary({ entries, startOpen }: GlossaryProps) {
  const [open, setOpen] = useState(startOpen);
  if (!entries || entries.length === 0) return null;

  return (
    <section className="glossary">
      <button type="button" className="glossary-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? 'Hide words' : 'Words in this snippet'}
      </button>
      {open && (
        <dl>
          {entries.map((entry) => (
            <div key={entry.term}>
              <dt>{entry.term}</dt>
              <dd>{entry.plain}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
