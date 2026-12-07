import { useRef } from 'react';
import { copy, localize } from '../data/content';
import { leavingProgress, useScrollProgress } from '../hooks/useScrollProgress';
import type { Locale } from '../types';

export function HeroCampaign({ locale }: { readonly locale: Locale }) {
  const photoRef = useRef<HTMLDivElement>(null);
  useScrollProgress(photoRef, leavingProgress);

  return (
    <div ref={photoRef} className="scroll-zoom--hero absolute inset-0 overflow-hidden">
      <div className="scroll-zoom__layer">
        <img
          src="/assets/collection-v2/hero-plum.webp"
          alt={localize(copy.hero.imageAlt, locale)}
          width={1536}
          height={1024}
          className="campaign-photo h-full w-full object-cover object-[35%_center] sm:object-[42%_center] lg:object-center"
        />
      </div>
    </div>
  );
}
