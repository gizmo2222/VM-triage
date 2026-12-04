import { cta, tagLink } from '../config';
import type { CtaMood } from '../cta';

interface Props {
  mood: CtaMood;
  packId: string;
  /** The costliest break-in this year, already in words. Absent for a clean year. */
  worst?: { title: string; cost: string };
}

/**
 * The FlintScope panel on the report (B6). A lucky year leads with the free
 * one-pager; a rough or middle year leads with the Starter. Where it sits is
 * the report's call. Links keep their UTM tags (`starter-<pack>`, `free-six-<pack>`).
 */
export function CtaPanel({ mood, packId, worst }: Props) {
  const starter = tagLink(cta.url, 'starter', packId);
  const free = cta.secondary ? tagLink(cta.secondary.url, 'free-six', packId) : null;
  const leadFree = mood === 'lucky' && cta.secondary !== null && free !== null;
  const heading = leadFree ? cta.lucky.heading : mood === 'rough' ? cta.rough.heading : cta.heading;

  return (
    <section class={`card cta cta--${mood}`} aria-labelledby="cta-title">
      <span class="kicker">{cta.kicker}</span>
      <h2 id="cta-title">{heading}</h2>
      {worst && <p class="cta__miss">{cta.worstMiss(worst.title, worst.cost)}</p>}
      {leadFree ? (
        <>
          <p>{cta.lucky.body}</p>
          <a class="btn btn--brass" href={free}>
            {cta.secondary!.linkLabel}
          </a>
          <p class="cta__secondary">
            {cta.lucky.starterText} <a href={starter}>{cta.lucky.starterLinkLabel}</a>
          </p>
        </>
      ) : (
        <>
          <p>{cta.body}</p>
          <a class="btn btn--brass" href={starter}>
            {cta.buttonLabel}
          </a>
          {cta.secondary && free && (
            <p class="cta__secondary">
              {cta.secondary.text} <a href={free}>{cta.secondary.linkLabel}</a>
            </p>
          )}
        </>
      )}
      {cta.finePrint && <p class="small cta__fine">{cta.finePrint}</p>}
    </section>
  );
}
