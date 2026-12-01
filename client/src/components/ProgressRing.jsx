import React from 'react';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ProgressRing({ label, value, total }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return <figure className="progress-ring" aria-label={`${label}: ${value} of ${total} (${percent}%)`}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle className="pr-track" cx="50" cy="50" r={RADIUS} />
      <circle className="pr-value" cx="50" cy="50" r={RADIUS} strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)} />
      <text x="50" y="50" className="pr-text">{percent}%</text>
    </svg>
    <figcaption><strong>{label}</strong><span>{value} of {total}</span></figcaption>
  </figure>;
}
