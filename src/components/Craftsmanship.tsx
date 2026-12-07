import { ArrowLeft, ArrowRight } from 'lucide-react';
import { copy, localize } from '../data/content';
import type { Locale } from '../types';
import { ScrollReveal } from './ScrollReveal';
import { ScrollZoom } from './ScrollZoom';

interface CraftsmanshipProps {
  readonly locale: Locale;
}

export function Craftsmanship({ locale }: CraftsmanshipProps) {
  const DirectionArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section id="craft" aria-labelledby="craft-title" className="relative isolate bg-date text-pearl">
      <ScrollZoom className="aspect-[4/3] sm:aspect-[16/9] lg:aspect-auto lg:h-[min(75svh,820px)]">
        <img
          src="/assets/collection-v2/craft-embroidery.webp"
          alt={localize(copy.craft.imageAlt, locale)}
          width={1536}
          height={1024}
          className="h-full w-full object-cover object-center"
          loading="lazy"
          decoding="async"
        />
      </ScrollZoom>
      <div className="px-safe py-12 [--gutter:1.25rem] sm:px-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-gradient-to-t lg:from-ink/95 lg:via-ink/75 lg:to-transparent lg:pb-14 lg:pt-28">
        <ScrollReveal className="mx-auto max-w-[1200px]">
          <h2 id="craft-title" className="display-heading max-w-2xl text-[clamp(2.65rem,5vw,5rem)] leading-[1.2]">
            {localize(copy.craft.title, locale)}
          </h2>
          <p className="mt-5 max-w-md text-base leading-8 text-pearl/90 sm:text-lg">
            {localize(copy.craft.body, locale)}
          </p>
          <a className="mt-4 inline-flex min-h-11 items-center gap-3 border-b border-copper text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pearl" href="#story">
            {localize(copy.story.action, locale)}
            <DirectionArrow aria-hidden="true" size={17} strokeWidth={1.25} />
          </a>
        </ScrollReveal>
      </div>
    </section>
  );
}
