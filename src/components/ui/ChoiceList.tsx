interface ChoiceListProps {
  choices: string[];
  selected: string | null;
  revealed: boolean;
  answer: string;
  onSelect: (choice: string) => void;
}

export function ChoiceList({ choices, selected, revealed, answer, onSelect }: ChoiceListProps) {
  return (
    <div className="choices" role="group" aria-label="Answers">
      {choices.map((choice) => {
        const isSelected = choice === selected;
        const isAnswer = revealed && choice === answer;
        const isWrongPick = revealed && isSelected && choice !== answer;
        const state = isAnswer ? 'is-correct' : isWrongPick ? 'is-wrong' : isSelected ? 'is-selected' : '';
        return (
          <button
            key={choice}
            type="button"
            className={`choice ${state}`.trim()}
            aria-pressed={isSelected}
            aria-disabled={revealed}
            onClick={() => {
              if (!revealed) onSelect(choice);
            }}
          >
            <span>{choice}</span>
            {isAnswer && <span className="choice-tag">Answer</span>}
            {isWrongPick && <span className="choice-tag">Your pick</span>}
          </button>
        );
      })}
    </div>
  );
}
