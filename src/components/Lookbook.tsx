import { ArrowUpRight, ChevronLeft, ChevronRight, Instagram, Play } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { brand } from '../data/brand';
import { copy, fillTemplate, localize, lookbook, products } from '../data/content';
import type { Locale, Product } from '../types';
import { LookbookReel } from './LookbookReel';

interface LookbookProps {
  readonly locale: Locale;
  readonly onProductOpen: (product: Product) => void;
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
export function Lookbook({ locale, onProductOpen }: LookbookProps) {
  const railRef = useRef<HTMLUListElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const activeRef = useRef(START_INDEX);
  const playback = useRef<{ origin: number; originY: number; target: number; arrived: boolean } | null>(null);
  const [active, setActive] = useState(START_INDEX);
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const handle = brand.instagramHandle.replace(/^@/, '');
  const PreviousIcon = locale === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = locale === 'ar' ? ChevronLeft : ChevronRight;

  const centre = useCallback((index: number, smooth: boolean) => {
    const rail = railRef.current;
    const card = rail?.children[index];
    if (!rail || !(card instanceof HTMLElement)) return;
    const railBox = rail.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const offset = cardBox.left + cardBox.width / 2 - (railBox.left + railBox.width / 2);
    const aligned = Math.abs(offset) < 1;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // An absolute target, not scrollBy: a relative scroll snaps onwards in its direction, so a
    // sub-pixel correction would jump a whole card.
    rail.scrollTo({
      left: aligned ? rail.scrollLeft : rail.scrollLeft + offset,
      behavior: smooth && !reduced && !aligned ? 'smooth' : 'instant',
    });
  }, []);

  const stop = useCallback((restoreViewport = true) => {
    const session = playback.current;
    if (!session) return;
    if (videoRef.current && document.pictureInPictureElement === videoRef.current) {
      void document.exitPictureInPicture().catch(() => {});
    }
    playback.current = null;

    const card = railRef.current?.children[session.target];
    const cover = card?.querySelector<HTMLButtonElement>('.look-card__cover');
    if (card?.contains(document.activeElement)) cover?.focus({ preventScroll: true });
    setPlaying(null);
    setFailed(false);
    centre(session.origin, true);
    if (restoreViewport) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: session.originY, behavior: reduced ? 'instant' : 'smooth' });
    }
  }, [centre]);

  // Mount and play inside the same tap so phones allow sound for side reels too.
  const start = (index: number) => {
    const look = lookbook[index];
    if (!look) return;
    const origin = playback.current?.origin ?? activeRef.current;
    playback.current = {
      origin,
      originY: playback.current?.originY ?? window.scrollY,
      target: index,
      arrived: activeRef.current === index,
    };
    flushSync(() => {
      setFailed(false);
      setPlaying(look.id);
      setAttempt((count) => count + 1);
    });
    centre(index, true);
    closeRef.current?.focus({ preventScroll: true });
    const card = railRef.current?.children[index]?.getBoundingClientRect();
    if (card) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({
        top: card.top + card.height / 2 - window.innerHeight / 2,
        behavior: reduced ? 'instant' : 'smooth',
      });
    }
    const video = videoRef.current;
    video?.play().catch((error: unknown) => {
      if (videoRef.current === video && !(error instanceof DOMException && error.name === 'AbortError')) {
        setFailed(true);
      }
    });
  };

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
      const centres = cards.map((card) => {
        const box = card.getBoundingClientRect();
        return box.left + box.width / 2;
      });
      const first = centres[0] ?? middle;
      const step = Math.abs((centres[1] ?? first) - first) || 1;
      const offsets = centres.map((cardCentre) => (cardCentre - middle) / step);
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

    const recenter = () => {
      centre(playback.current?.target ?? activeRef.current, false);
      measure();
    };

    recenter();
    rail.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', recenter);
    return () => {
      cancelAnimationFrame(frame);
      rail.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', recenter);
    };
  }, [centre, locale]);

  // Ignore intermediate cards while the selected reel is moving to the centre.
  useEffect(() => {
    const session = playback.current;
    if (!playing || !session) return;
    if (active === session.target) session.arrived = true;
    else if (session.arrived) stop();
  }, [playing, active, stop]);

  useEffect(() => {
    const rail = railRef.current;
    if (!playing || !rail) return;
    // Only a gallery that has been mostly on screen can leave it: a reel started while the
    // gallery is half in view is not stopped at once, and fullscreen does not count as leaving.
    let seen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || document.fullscreenElement || document.pictureInPictureElement) return;
        if (entry.intersectionRatio >= 0.5) seen = true;
        else if (seen) stop(false);
      },
      { threshold: [0, 0.5] },
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) stop();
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
      data-spotlight={playing ? '' : undefined}
      className="look-showroom relative px-safe pb-9 pt-10 text-pearl [--gutter:1.25rem] sm:pb-12 sm:pt-12 sm:[--gutter:2rem] lg:pt-14 lg:[--gutter:2.5rem]"
    >
      <div className="look-showroom__setting" aria-hidden="true">
        <img src="/assets/lookbook/boutique-mb-design.webp" alt="" loading="lazy" decoding="async" />
      </div>
      <div
        className="look-dim"
        data-on={playing ? '' : undefined}
        aria-hidden="true"
        onClick={() => stop()}
      />

      <div className="relative mx-auto max-w-[1500px]" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <div className="look-bleed">
        <ul ref={railRef} className="look-gallery">
          {lookbook.map((look, index) => {
            const isActive = index === active;
            const isPlaying = look.id === playing;
            return (
              <li key={look.id} className="look-card" data-current={isActive ? '' : undefined} data-playing={isPlaying ? '' : undefined}>
                <div className="look-card__body">
                <button
                  type="button"
                  className="look-card__cover block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-copper"
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`${localize(copy.lookbook.watch, locale)} · ${localize(look.alt, locale)}`}
                  tabIndex={playing ? -1 : 0}
                  onClick={() => start(index)}
                >
                  <img
                    src={look.src}
                    srcSet={`${look.srcSmall} 360w, ${look.src} ${look.width}w`}
                    sizes="(min-width: 1200px) 390px, (min-width: 640px) 33vw, 60vw"
                    width={look.width}
                    height={look.height}
                    alt=""
                    className="look-card__photo h-full w-full object-cover object-[center_23%]"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="look-card__play" aria-hidden="true">
                    <Play size={26} fill="currentColor" strokeWidth={1.25} />
                  </span>
                </button>

                {isPlaying && (
                  <LookbookReel
                    key={attempt}
                    locale={locale}
                    look={look}
                    product={products.find((product) => product.id === look.productId)}
                    videoRef={videoRef}
                    closeRef={closeRef}
                    failed={failed}
                    onClose={stop}
                    onError={() => setFailed(true)}
                    onRetry={() => start(index)}
                    onProductOpen={(product) => {
                      stop();
                      onProductOpen(product);
                    }}
                  />
                )}
                </div>
              </li>
            );
          })}
        </ul>
        </div>

        {lookbook.length > 0 && (
          <div className="look-navigation mx-auto max-w-xl text-center" aria-hidden={playing ? true : undefined}>
            <div className="look-pagination flex items-center justify-center gap-3">
              <button
                type="button"
                className="look-nav"
                aria-label={localize(copy.lookbook.previous, locale)}
                disabled={active === 0}
                tabIndex={playing ? -1 : undefined}
                onClick={() => centre(active - 1, true)}
              >
                <PreviousIcon size={20} strokeWidth={1.4} aria-hidden="true" />
              </button>
              <div role="group" aria-label={localize(copy.lookbook.reels, locale)} className="flex items-center">
                {lookbook.map((look, index) => (
                  <button
                    key={look.id}
                    type="button"
                    className="look-dot"
                    aria-current={index === active ? 'true' : undefined}
                    tabIndex={playing ? -1 : undefined}
                    aria-label={fillTemplate(localize(copy.lookbook.showReel, locale), { index: String(index + 1) })}
                    onClick={() => centre(index, true)}
                  >
                    <span aria-hidden="true" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="look-nav"
                aria-label={localize(copy.lookbook.next, locale)}
                disabled={active === lookbook.length - 1}
                tabIndex={playing ? -1 : undefined}
                onClick={() => centre(active + 1, true)}
              >
                <NextIcon size={20} strokeWidth={1.4} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div className="look-showroom__intro mx-auto max-w-2xl text-center">
          <h2 id="lookbook-title" className="display-heading text-[clamp(2.15rem,4vw,4rem)] leading-[1.12]">
            {localize(copy.lookbook.title, locale)}
          </h2>
          <p className="mt-3 text-sm leading-6 text-pearl sm:text-base">{localize(copy.lookbook.body, locale)}</p>
          {handle && (
            <a
              className="look-instagram"
              tabIndex={playing ? -1 : undefined}
              href={`https://www.instagram.com/${handle}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram aria-hidden="true" size={21} strokeWidth={1.6} />
              {localize(copy.lookbook.follow, locale)}
              <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.4} className="rtl:-scale-x-100" />
              <span className="sr-only">({locale === 'ar' ? 'يفتح في نافذة جديدة' : 'opens in a new tab'})</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
