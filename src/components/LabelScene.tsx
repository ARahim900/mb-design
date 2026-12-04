import { useRef } from 'react';
import { copy, localize } from '../data/content';
import { pinnedProgress, useScrollProgress } from '../hooks/useScrollProgress';
import type { Locale } from '../types';

export function LabelScene({ locale }: { readonly locale: Locale }) {
  const sceneRef = useRef<HTMLElement>(null);
  useScrollProgress(sceneRef, pinnedProgress);

  return (
    <section ref={sceneRef} id="signature" className="label-scene" aria-labelledby="signature-title">
      <div className="label-scene__pin">
        <div>
          <h2 id="signature-title" className="display-heading mb-4 text-4xl sm:text-6xl">{localize(copy.label.title, locale)}</h2>
          <p className="max-w-md text-base leading-relaxed">{localize(copy.label.body, locale)}</p>
        </div>
        <figure className="label-scene__garment">
          <img alt={localize(copy.label.sceneAlt, locale)} loading="lazy" decoding="async" width="960" height="960"
            src="/assets/atelier/plum-collar-480.webp" srcSet="/assets/atelier/plum-collar-480.webp 480w, /assets/atelier/plum-collar-960.webp 960w"
            sizes="(min-width: 800px) 44vw, 88vw" className="h-full w-full object-cover" />
          <figcaption className="absolute bottom-2 start-2 bg-date px-2 py-1 text-xs text-pearl">
            {locale === 'ar' ? 'تصوّر بالذكاء الاصطناعي' : 'AI visual study'}
          </figcaption>
          <div className="label-scene__patch"><img src="/brand/mb-design-logo-light.svg" alt="" className="h-full w-full object-contain" /></div>
        </figure>
      </div>
    </section>
  );
}
