import { LIKERT_OPTIONS } from '../data/subjects';
import type { AnswerValue } from '../engine/recommend';

interface LikertScaleProps {
  value?: AnswerValue;
  onChange: (value: AnswerValue) => void;
  subjectName: string;
  questionId: string;
}

export function LikertScale({ value, onChange, subjectName, questionId }: LikertScaleProps) {
  return (
    <div className="likert">
      <div
        className="likert-options"
        role="radiogroup"
        aria-label={`Mức đồng ý cho câu hỏi về ${subjectName}`}
        id={`scale-${questionId}`}
      >
        {LIKERT_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`likert-option${selected ? ' is-selected' : ''}`}
              onClick={() => onChange(option.value)}
              title={option.label}
              aria-label={`${option.value} — ${option.label}`}
            >
              <span className="likert-num">{option.value}</span>
              <span className="likert-label">{option.shortLabel}</span>
            </button>
          );
        })}
      </div>
      <div className="likert-anchors" aria-hidden="true">
        <span>Không đúng chút nào</span>
        <span>Rất đúng với mình</span>
      </div>
    </div>
  );
}
