import React from 'react';

// Steps are filled up to the current one; labels hide on phones, where the text line below says the step.
export default function StageTracker({ stages, step }) {
  return <ol className="tracker" aria-label={`Step ${step} of ${stages.length}: ${stages[step - 1]}`}>
    {stages.map((label, i) => {
      const state = i + 1 < step ? 'done' : i + 1 === step ? 'current' : 'todo';
      return <li key={label} className={'tracker-step ' + state}>
        <span className="tracker-dot" aria-hidden="true" />
        <span className="tracker-label">{label}</span>
      </li>;
    })}
  </ol>;
}
