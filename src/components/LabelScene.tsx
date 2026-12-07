import { useRef } from 'react';
import { copy, localize, products } from '../data/content';
import { pinnedProgress, useScrollProgress } from '../hooks/useScrollProgress';
import type { Locale } from '../types';

const joud = products.find((product) => product.id === 'joud');

/**
 * One pinned scene in three stops, driven by `--p`: the whole Joud abaya zooms slowly into
 * its sleeve, the cuff embroidery dissolves in, then the back-neck label settles at the collar.
 */
export function LabelScene({ locale }: { readonly locale: Locale }) {
  const sceneRef = useRef<HTMLElement>(null);
  useScrollProgress(sceneRef, pinnedProgress);
  const aiStudy = localize(copy.label.aiStudy, locale);

  return (
    <section ref={sceneRef} id="signature" className="detail-scene" aria-labelledby="signature-title">
      <div className="detail-scene__pin">
        <div className="detail-scene__copy">
          <h2 id="signature-title" className="sr-only">{localize(copy.label.sceneTitle, locale)}</h2>
          {joud && (
            <div className="detail-scene__caption detail-scene__caption--1">
              <h3 className="display-heading mb-3 text-4xl sm:text-6xl short:text-4xl">{localize(joud.name, locale)}</h3>
              <p className="max-w-md text-base leading-relaxed">{localize(joud.description, locale)}</p>
            </div>
          )}
          <div className="detail-scene__caption detail-scene__caption--2">
            <h3 className="display-heading mb-3 text-4xl sm:text-6xl short:text-4xl">{localize(copy.label.cuffTitle, locale)}</h3>
            <p className="max-w-md text-base leading-relaxed">{joud ? localize(joud.signature, locale) : ''}</p>
          </div>
          <div className="detail-scene__caption detail-scene__caption--3">
            <h3 className="display-heading mb-3 text-4xl sm:text-6xl short:text-4xl">{localize(copy.label.title, locale)}</h3>
            <p className="max-w-md text-base leading-relaxed">{localize(copy.label.body, locale)}</p>
          </div>
        </div>

        <div className="detail-scene__frame">
          {joud && (
            <figure className="detail-scene__layer detail-scene__layer--1">
              <img alt={localize(joud.imageAlt, locale)} loading="lazy" decoding="async" width="1122" height="1402"
                src={joud.image} className="h-full w-full object-cover" />
            </figure>
          )}
          <figure className="detail-scene__layer detail-scene__layer--2">
            <img alt={localize(copy.label.cuffAlt, locale)} loading="lazy" decoding="async" width="960" height="1200"
              src="/assets/atelier/joud-cuff-480.webp" srcSet="/assets/atelier/joud-cuff-480.webp 480w, /assets/atelier/joud-cuff-960.webp 960w"
              sizes="(min-width: 800px) 40vw, 88vw" className="h-full w-full object-cover" />
            <figcaption className="detail-scene__study">{aiStudy}</figcaption>
          </figure>
          <figure className="detail-scene__layer detail-scene__layer--3">
            <div className="detail-scene__collar">
              <img alt={localize(copy.label.sceneAlt, locale)} loading="lazy" decoding="async" width="960" height="960"
                src="/assets/atelier/plum-collar-480.webp" srcSet="/assets/atelier/plum-collar-480.webp 480w, /assets/atelier/plum-collar-960.webp 960w"
                sizes="(min-width: 800px) 50vw, 110vw" className="h-full w-full object-cover" />
              <div className="detail-scene__patch"><img src="/brand/mb-design-logo-light.svg" alt="" className="h-full w-full object-contain" /></div>
            </div>
            <figcaption className="detail-scene__study">{aiStudy}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
