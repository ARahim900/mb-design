import { useState } from 'react';
import { localize } from '../data/content';
import type { Locale } from '../types';

const colours = [
  { id: 'burgundy', name: { ar: 'عنّابي', en: 'Burgundy' }, swatch: '#570D21', position: 'left top' },
  { id: 'emerald', name: { ar: 'أخضر زمردي', en: 'Emerald green' }, swatch: '#07382B', position: 'right top' },
  { id: 'navy', name: { ar: 'أزرق كحلي', en: 'Midnight navy' }, swatch: '#141F39', position: 'left bottom' },
  { id: 'ivory', name: { ar: 'عاجي', en: 'Ivory' }, swatch: '#F5DEB8', position: 'right bottom' },
] as const;

export function Sumo({ locale }: { readonly locale: Locale }) {
  const [selected, setSelected] = useState<(typeof colours)[number]['id']>('burgundy');
  const active = colours.find((colour) => colour.id === selected) ?? colours[0];
  const name = localize(active.name, locale);
  const isArabic = locale === 'ar';

  return (
    <section id="sumo" aria-labelledby="sumo-title"
      className="bg-date px-safe py-12 text-pearl [--gutter:1.25rem] sm:py-20 sm:[--gutter:2rem]">
      <div className="mx-auto grid max-w-[1060px] items-center gap-8 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
        <div className="md:order-2">
          <h2 id="sumo-title" className="display-heading text-[clamp(3rem,7vw,6rem)] leading-tight">
            <bdi dir="ltr">Sumo</bdi>
          </h2>
          <p className="mt-2 text-pearl/85">
            {isArabic ? 'عباية بتطريز ذهبي، بأربعة ألوان.' : 'A gold-embroidered abaya in four colours.'}
          </p>
          <fieldset className="mt-6">
            <legend className="text-sm text-pearl">
              {isArabic ? 'اختاري اللون' : 'Choose a colour'}
            </legend>
            <div className="mt-2 flex gap-3">
              {colours.map((colour) => (
                <label key={colour.id} className="sumo-swatch" title={localize(colour.name, locale)}>
                  <input type="radio" name="sumo-colour" value={colour.id} checked={selected === colour.id}
                    onChange={() => setSelected(colour.id)} className="sr-only" />
                  <span className="sr-only">{localize(colour.name, locale)}</span>
                  <span aria-hidden="true" style={{ backgroundColor: colour.swatch }} />
                </label>
              ))}
            </div>
            <p className="mt-3 text-sm text-pearl/90" role="status">{name}</p>
          </fieldset>
        </div>

        <div className="sumo-image" role="img"
          aria-label={isArabic ? `عباية Sumo باللون ${name} مع تطريز ذهبي` : `Sumo abaya in ${name} with gold embroidery`}>
          {colours.map((colour) => (
            <span key={colour.id} className="sumo-image__colour" aria-hidden="true"
              data-selected={colour.id === selected ? '' : undefined}
              style={{ backgroundPosition: colour.position }} />
          ))}
        </div>
      </div>
    </section>
  );
}
