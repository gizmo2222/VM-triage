import { copy } from '@content/copy/smallbiz';

/**
 * B25: "How the dice work", a closed fold on the Intro and the report.
 * Native details/summary, so it opens from the keyboard and reads as a
 * disclosure to screen readers. The +/− marker is text (`.fold`), so it
 * survives forced colours.
 */
export function DiceExplainer() {
  return (
    <details class="fold dice">
      <summary>{copy.dice.heading}</summary>
      <ul class="how">
        {copy.dice.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}
