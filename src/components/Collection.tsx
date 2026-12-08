import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { type FocusEvent, useLayoutEffect, useRef, useState } from 'react';
import { copy, fillTemplate, formatOmr, localize, products } from '../data/content';
import type { Locale, Product } from '../types';
import { ScrollZoom } from './ScrollZoom';

const scrollStoryQuery = '(min-height: 640px) and (prefers-reduced-motion: no-preference)';

function pinnedStart(section: HTMLElement, stage: HTMLElement): number {
  return window.scrollY + section.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
}

interface CollectionProps {
  readonly locale: Locale;
  readonly favourites: readonly string[];
  readonly onFavouriteToggle: (productId: string) => void;
  readonly onProductOpen: (product: Product) => void;
}

export function Collection({ locale, favourites, onFavouriteToggle, onProductOpen }: CollectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wishlistRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLUListElement>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  const visibleProducts = savedOnly ? products.filter((product) => favourites.includes(product.id)) : products;

  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const syncEdges = () => {
      const position = Math.abs(rail.scrollLeft);
      const next = { start: position < 2, end: rail.scrollWidth - rail.clientWidth - position < 2 };
      setEdges((current) => current.start === next.start && current.end === next.end ? current : next);
    };
    const observer = new ResizeObserver(syncEdges);
    observer.observe(rail);
    rail.addEventListener('scroll', syncEdges, { passive: true });
    syncEdges();
    return () => {
      observer.disconnect();
      rail.removeEventListener('scroll', syncEdges);
    };
  }, [locale, visibleProducts.length]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const rail = railRef.current;
    if (savedOnly || !section || !stage || !rail || visibleProducts.length < 2) return;

    const media = window.matchMedia(scrollStoryQuery);
    const sign = locale === 'ar' ? -1 : 1;
    let frame = 0;
    let travel = 0;

    const sync = () => {
      frame = 0;
      if (!section.hasAttribute('data-scroll-story') || travel <= 0) return;
      const distance = Math.min(Math.max(window.scrollY - pinnedStart(section, stage), 0), travel);
      rail.scrollLeft = distance * sign;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };

    const measure = () => {
      section.toggleAttribute('data-scroll-story', media.matches);
      travel = rail.scrollWidth - rail.clientWidth;
      if (!media.matches || travel <= 0) {
        section.removeAttribute('data-scroll-story');
        section.style.removeProperty('--collection-travel');
        return;
      }
      // Hold the last design briefly before releasing the sticky stage.
      const finish = Math.min(rail.clientWidth * 0.16, 90);
      section.style.setProperty('--collection-travel', `${travel + finish}px`);
      schedule();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    window.addEventListener('scroll', schedule, { passive: true });
    media.addEventListener('change', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      media.removeEventListener('change', measure);
      section.removeAttribute('data-scroll-story');
      section.style.removeProperty('--collection-travel');
    };
  }, [locale, savedOnly, visibleProducts.length]);

  const scrollStoryTo = (distance: number, rail: HTMLUListElement) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section?.hasAttribute('data-scroll-story') || !stage) return false;
    const offset = Math.min(Math.max(distance, 0), rail.scrollWidth - rail.clientWidth);
    window.scrollTo({ top: pinnedStart(section, stage) + offset, behavior: 'smooth' });
    return true;
  };

  const revealFocusedCard = (event: FocusEvent<HTMLUListElement>) => {
    const target = event.target;
    if (!target.matches(':focus-visible')) return;
    const card = target.closest('li');
    const rail = event.currentTarget;
    const first = rail.firstElementChild;
    if (!card || !first) return;
    const viewport = rail.getBoundingClientRect();
    const bounds = card.getBoundingClientRect();
    if (bounds.left >= viewport.left - 1 && bounds.right <= viewport.right + 1) return;
    scrollStoryTo(Math.abs(bounds.left - first.getBoundingClientRect().left), rail);
  };

  const step = (direction: -1 | 1) => {
    const rail = railRef.current;
    const [first, second] = Array.from(rail?.children ?? []);
    if (!rail || !first || !second) return;

    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (scrollStoryTo(Math.abs(rail.scrollLeft) + Math.abs(stride) * direction, rail)) return;
    rail.scrollTo({ left: rail.scrollLeft + stride * direction, behavior: reduced ? 'auto' : 'smooth' });
  };

  const PreviousIcon = locale === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = locale === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <section ref={sectionRef} id="collection" aria-labelledby="collection-title" className="collection-story relative bg-champagne">
      <div ref={stageRef} className="showroom relative isolate py-12 sm:py-20 lg:py-24">
        <img
          className="showroom-backdrop absolute inset-0 h-full w-full object-cover"
          src="/assets/collection-v2/showroom.webp"
          alt=""
          width={1440}
          height={811}
          loading="lazy"
          decoding="async"
        />
        <div className="mx-auto flex max-w-[1264px] flex-col items-center gap-4 px-safe [--gutter:1.25rem] sm:[--gutter:2rem] lg:flex-row lg:items-end lg:justify-between">
          <div className="text-center lg:text-start">
            <h2 id="collection-title" className="display-heading text-[clamp(2.25rem,6vw,5.25rem)] leading-tight text-date">
              {localize(copy.collection.title, locale)}
            </h2>
            <p className="mt-3 text-sm text-date sm:text-base">{localize(copy.collection.secondary, locale)}</p>
          </div>
          <button
            ref={wishlistRef}
            type="button"
            aria-pressed={savedOnly}
            onClick={() => {
              if (sectionRef.current?.hasAttribute('data-scroll-story')) {
                sectionRef.current.scrollIntoView({ behavior: 'instant', block: 'start' });
              }
              setSavedOnly((current) => !current);
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-pearl px-4 text-sm text-date focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-date aria-pressed:bg-date aria-pressed:text-pearl"
          >
            <Heart aria-hidden="true" size={17} fill={savedOnly ? 'currentColor' : 'none'} />
            {localize(copy.collection.wishlist, locale)}
            <span className="tabular-nums">({favourites.length})</span>
          </button>
        </div>

        {visibleProducts.length > 0 ? (
          <ul ref={railRef} onFocusCapture={revealFocusedCard} id="collection-products" className="showroom-rail collection-rail mx-auto mt-7 max-w-[1264px] sm:mt-10">
            {visibleProducts.map((product) => {
              const saved = favourites.includes(product.id);
              const name = localize(product.name, locale);
              return (
                <li key={product.id} className="relative min-w-0">
                  <button
                    type="button"
                    className="block w-full text-start focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-date"
                    aria-labelledby={`${product.id}-name ${product.id}-price`}
                    onClick={() => onProductOpen(product)}
                  >
                    <ScrollZoom as="span" className="aspect-[4/5]">
                      <img src={product.image} alt={localize(product.imageAlt, locale)}
                        loading="lazy" decoding="async" className="h-full w-full object-cover"
                        style={{ objectPosition: product.imagePosition }} />
                    </ScrollZoom>
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2 pt-3 text-date">
                      <span id={`${product.id}-name`} className="font-display text-2xl sm:text-3xl">{name}</span>
                      <bdi id={`${product.id}-price`} className="text-sm tabular-nums">{formatOmr(product.priceOmr, locale)}</bdi>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={saved}
                    aria-label={fillTemplate(localize(copy.collection.saveProduct, locale), { name })}
                    onClick={() => {
                      if (savedOnly) wishlistRef.current?.focus({ preventScroll: true });
                      onFavouriteToggle(product.id);
                    }}
                    className="absolute end-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-pearl text-date focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-date"
                  >
                    <Heart aria-hidden="true" size={19} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p role="status" className="mx-auto mt-7 max-w-[1264px] px-safe text-date [--gutter:1.25rem] sm:[--gutter:2rem]">
            {localize(copy.collection.wishlistEmpty, locale)}
          </p>
        )}
        {visibleProducts.length > 1 && !(edges.start && edges.end) && (
          <div className="showroom-controls mt-2 flex justify-center gap-2 lg:hidden">
            <button
              type="button"
              aria-label={localize(copy.collection.previous, locale)}
              aria-controls="collection-products"
              disabled={edges.start}
              onClick={() => step(-1)}
              className="showroom-nav"
            >
              <PreviousIcon aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              aria-label={localize(copy.collection.next, locale)}
              aria-controls="collection-products"
              disabled={edges.end}
              onClick={() => step(1)}
              className="showroom-nav"
            >
              <NextIcon aria-hidden="true" size={20} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
