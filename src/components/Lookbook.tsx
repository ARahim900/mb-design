import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { brand } from '../data/brand';
import { copy, localize, lookbook } from '../data/content';
import type { Locale } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface LookbookProps {
  readonly locale: Locale;
}

// The gallery opens on a middle reel, so covers fan out on both sides of it.
const START_INDEX = Math.min(2, lookbook.length - 1);
const MAX_DISTANCE = 2.5;

/**
 * A fanned gallery of reel covers. The rail scrolls natively (swipe, trackpad, keyboard); each
 * card reads its distance from the centre as `--d` / `--a` and its body tilts and recedes with
 * it. Only the body is transformed: the list item is the snap target and has to stay put. The
 * centre reel plays in place, with the rest of the page dimmed until it ends or is left.
 */
export function Lookbook({ locale }: LookbookProps) {
  const railRef = useRef<HTMLUListElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const activeRef = useRef(START_INDEX);
  const [active, setActive] = useState(START_INDEX);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const handle = brand.instagramHandle.replace(/^@/, '');
  const opensInstagram = localize(copy.lookbook.opensInstagram, locale);
  const PreviousIcon = locale === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = locale === 'ar' ? ChevronLeft : ChevronRight;
  const activeLook = lookbook[active];

  const stop = useCallback(() => {
    // Focus goes back to the cover it came from, so it is not dropped when the video is removed.
    const card = railRef.current?.querySelector('[data-playing]');
    const cover = card?.querySelector<HTMLButtonElement>('.look-card__cover');
    if (card?.contains(document.activeElement)) cover?.focus({ preventScroll: true });
    setPlaying(null);
    setFailed(false);
  }, []);

  // The video is mounted and started inside the tap itself; a phone only allows sound then.
  const start = (id: string) => {
    flushSync(() => {
      setFailed(false);
      setPlaying(id);
      setAttempt((count) => count + 1);
    });
    closeRef.current?.focus({ preventScroll: true });
    videoRef.current?.play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true);
    });
  };

  const centre = useCallback((index: number, smooth: boolean) => {
    const rail = railRef.current;
    const card = rail?.children[index];
    if (!rail || !(card instanceof HTMLElement)) return;
    const railBox = rail.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const offset = cardBox.left + cardBox.width / 2 - (railBox.left + railBox.width / 2);
    if (Math.abs(offset) < 1) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // An absolute target, not scrollBy: a relative scroll snaps onwards in its direction, so a
    // sub-pixel correction would jump a whole card.
    rail.scrollTo({ left: rail.scrollLeft + offset, behavior: smooth && !reduced ? 'smooth' : 'auto' });
  }, []);

  // Writes each card's distance from the centre once per frame while the rail moves. A language
  // switch flips the rail's direction, so the reel that was in the centre is put back there
  // before the browser reports the flipped scroll position.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const railBox = rail.getBoundingClientRect();
      const middle = railBox.left + railBox.width / 2;
      const cards = Array.from(rail.children).filter((card): card is HTMLElement => card instanceof HTMLElement);
      // Every box is read before any style is written, so a frame costs one layout, not one per card.
      const offsets = cards.map((card) => {
        const box = card.getBoundingClientRect();
        const step = box.width * 0.78;
        return step > 0 ? (box.left + box.width / 2 - middle) / step : 0;
      });
      let nearest = 0;

      cards.forEach((card, index) => {
        const raw = offsets[index] ?? 0;
        const distance = Math.max(-MAX_DISTANCE, Math.min(MAX_DISTANCE, raw));
        card.style.setProperty('--d', distance.toFixed(3));
        card.style.setProperty('--a', Math.abs(distance).toFixed(3));
        card.style.zIndex = String(9 - Math.round(Math.abs(distance) * 2));
        if (Math.abs(raw) < Math.abs(offsets[nearest] ?? 0)) nearest = index;
      });
      activeRef.current = nearest;
      setActive(nearest);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    centre(activeRef.current, false);
    measure();
    rail.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      rail.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [centre, locale]);

  // The spotlight ends when another reel takes the centre, the gallery leaves the screen, or Escape.
  useEffect(() => {
    if (playing && activeLook?.id !== playing) stop();
  }, [playing, activeLook, stop]);

  useEffect(() => {
    const rail = railRef.current;
    if (!playing || !rail) return;
    // Only a gallery that has been mostly on screen can leave it: a reel started while the
    // gallery is half in view is not stopped at once, and fullscreen does not count as leaving.
    let seen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || document.fullscreenElement) return;
        if (entry.intersectionRatio >= 0.5) seen = true;
        else if (seen) stop();
      },
      { threshold: [0, 0.5] },
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stop();
    };
    observer.observe(rail);
    window.addEventListener('keydown', onKey);
    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
    };
  }, [playing, stop]);

  return (
    <section
      id="lookbook"
      aria-labelledby="lookbook-title"
      className={`relative scroll-mt-8 bg-date px-safe py-20 text-pearl [--gutter:1rem] sm:py-28 sm:[--gutter:1.5rem] lg:py-32 lg:[--gutter:2.5rem] ${playing ? 'z-[60]' : ''}`}
    >
      <div
        className="look-dim"
        data-on={playing ? '' : undefined}
        aria-hidden="true"
        onClick={stop}
      />

      <div className="mx-auto max-w-[1500px]" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <ScrollReveal className="mb-6 flex flex-wrap items-end justify-between gap-6 sm:mb-8">
          <div className="max-w-xl">
            <h2 id="lookbook-title" className="display-heading text-[clamp(3.4rem,5vw,5.4rem)] leading-[1.05]">
              {localize(copy.lookbook.title, locale)}
            </h2>
            <span className="my-6 block h-px w-14 bg-copper" aria-hidden="true" />
            <p className="text-base leading-8 text-pearl/80">{localize(copy.lookbook.body, locale)}</p>
          </div>
          {handle && (
            <a
              className="inline-flex min-h-11 items-center gap-2 border-b border-copper pb-2 text-sm transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
              href={`https://www.instagram.com/${handle}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{localize(copy.lookbook.follow, locale)}</span>
              <span className="font-latin" dir="ltr">@{handle}</span>
              <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.4} className="rtl:-scale-x-100" />
              <span className="sr-only">{opensInstagram}</span>
            </a>
          )}
        </ScrollReveal>

        <div className="look-bleed">
        <ul ref={railRef} className="look-gallery">
          {lookbook.map((look, index) => {
            const isActive = index === active;
            const isPlaying = look.id === playing;
            return (
              <li key={look.id} className="look-card" data-playing={isPlaying ? '' : undefined}>
                <div className="look-card__body">
                <button
                  type="button"
                  className="look-card__cover block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-copper"
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={isActive ? `${localize(copy.lookbook.watch, locale)} · ${localize(look.alt, locale)}` : localize(look.alt, locale)}
                  tabIndex={isPlaying ? -1 : 0}
                  onClick={() => (isActive ? start(look.id) : centre(index, true))}
                >
                  <img
                    src={look.src}
                    srcSet={`${look.srcSmall} 360w, ${look.src} ${look.width}w`}
                    sizes="(min-width: 1024px) 320px, 58vw"
                    width={look.width}
                    height={look.height}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="look-card__play" aria-hidden="true">
                    <Play size={20} strokeWidth={1.4} />
                  </span>
                </button>

                {isPlaying && (
                  <>
                    <video
                      key={attempt}
                      ref={videoRef}
                      controls
                      playsInline
                      preload="auto"
                      poster={look.src}
                      src={look.videoSrc}
                      aria-label={localize(look.alt, locale)}
                      className="absolute inset-0 h-full w-full bg-black object-cover"
                      onEnded={stop}
                      onError={() => setFailed(true)}
                    />
                    <button
                      ref={closeRef}
                      type="button"
                      className="absolute end-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-ink/70 text-pearl focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                      aria-label={localize(copy.lookbook.close, locale)}
                      onClick={stop}
                    >
                      <X size={20} aria-hidden="true" />
                    </button>
                    {failed && (
                      <div className="absolute inset-x-0 bottom-0 bg-ink/90 p-4 text-sm">
                        <p role="alert">{localize(copy.lookbook.playbackError, locale)}</p>
                        <button type="button" className="min-h-11 underline" onClick={() => start(look.id)}>
                          {localize(copy.lookbook.retry, locale)}
                        </button>
                      </div>
                    )}
                  </>
                )}
                </div>
              </li>
            );
          })}
        </ul>
        </div>

        {activeLook && (
          <div className="mx-auto flex max-w-md items-center gap-2 rounded-full border border-pearl/15 bg-pearl/[0.06] p-1.5">
            <button
              type="button"
              className="look-nav"
              aria-label={localize(copy.lookbook.previous, locale)}
              disabled={active === 0}
              onClick={() => centre(active - 1, true)}
            >
              <PreviousIcon size={20} strokeWidth={1.4} aria-hidden="true" />
            </button>
            <a
              className="group flex min-h-11 min-w-0 flex-1 items-center gap-3 px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
              href={`https://www.instagram.com/reel/${activeLook.reel}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="shrink-0 font-latin text-sm tabular-nums text-copper" dir="ltr">
                {active + 1} / {lookbook.length}
              </span>
              <span className="line-clamp-2 flex-1 text-xs leading-5 text-pearl/85 transition-colors group-hover:text-copper" aria-live="polite">
                {localize(activeLook.alt, locale)}
              </span>
              <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.4} className="shrink-0 text-pearl/70 rtl:-scale-x-100" />
              <span className="sr-only">{localize(copy.lookbook.openReel, locale)} {opensInstagram}</span>
            </a>
            <button
              type="button"
              className="look-nav"
              aria-label={localize(copy.lookbook.next, locale)}
              disabled={active === lookbook.length - 1}
              onClick={() => centre(active + 1, true)}
            >
              <NextIcon size={20} strokeWidth={1.4} aria-hidden="true" />
            </button>
          </div>
        )}

        {handle && (
          <p className="mt-8 text-center">
            <a
              className="inline-flex min-h-11 items-center gap-2 border-b border-copper pb-2 text-sm transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
              href={`https://www.instagram.com/${handle}/reels/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {localize(copy.lookbook.moreReels, locale)}
              <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.4} className="rtl:-scale-x-100" />
              <span className="sr-only">{opensInstagram}</span>
            </a>
          </p>
        )}
      </div>
    </section>
  );
}
