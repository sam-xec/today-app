import { Fragment } from 'react';
import type { SummaryPart } from '../domain/summary.ts';

/** The day as a headline. Each part is marked, like a highlighter in a planner, in the colour it has everywhere else. */
export function Summary({ parts }: { parts: SummaryPart[] }) {
  return (
    <h1 className="summary">
      {parts.map(({ kind, text }, index) => (
        <Fragment key={index}>
          {index > 0 && ', '}
          {kind ? <span className={`mark ${kind}`}>{text}</span> : text}
        </Fragment>
      ))}
    </h1>
  );
}
