import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { copy, localize } from '../data/content';
import { leavingProgress, useScrollProgress } from '../hooks/useScrollProgress';
import type { Locale } from '../types';

const scenes = [
  { file: 'hero-plum', alt: copy.hero.imageAlt, title: { en: 'Plum silhouette', ar: 'العباية البرقوقية' }, crop: 'object-[35%_center] sm:object-[42%_center] lg:object-center' },
  { file: 'craft-embroidery', alt: copy.craft.imageAlt, title: { en: 'Copper embroidery', ar: 'التطريز النحاسي' }, crop: 'object-center' },
  { file: 'story-cinnamon', alt: copy.story.imageAlt, title: { en: 'Cinnamon in motion', ar: 'انسياب بلون القرفة' }, crop: 'object-[44%_center] lg:object-center' },
] as const;

const intervalMs = 5000;
const cameraMoves = [
  ['scale(1)', 'scale(1.065)'],
  ['translateX(1.5%) scale(1.06)', 'translateX(-1.5%) scale(1.08)'],
  ['scale(1.025)', 'translateX(-1.25%) scale(1.075)'],
] as const;
const motionQuery = '(prefers-reduced-motion: reduce)';

export function HeroCampaign({ locale }: { readonly locale: Locale }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const camera = useRef<Animation | null>(null);
  const [shown, setShown] = useState(0);
  const [requested, setRequested] = useState(0);
  const [ready, setReady] = useState<readonly number[]>([]);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabActive, setTabActive] = useState(!document.hidden);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  useScrollProgress(layerRef, leavingProgress);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const motion = window.matchMedia(motionQuery);
    const updateMotion = () => setReduced(motion.matches);
    const updateTab = () => setTabActive(!document.hidden);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.2), { threshold: [0, 0.2] });
    observer.observe(layer);
    motion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateTab);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateTab);
    };
  }, []);

  useEffect(() => {
    if (ready.includes(requested)) setShown(requested);
  }, [ready, requested]);

  useEffect(() => {
    if (paused || reduced || !visible || !tabActive) return;
    const timer = window.setTimeout(() => setRequested((requested + 1) % scenes.length), intervalMs);
    return () => window.clearTimeout(timer);
  }, [paused, reduced, visible, tabActive, requested, shown]);

  useEffect(() => {
    const photo = layerRef.current?.querySelector<HTMLImageElement>('img[aria-hidden="false"]');
    if (!photo) return;
    photo.style.removeProperty('transform');
    if (reduced) return;

    const [from, to] = cameraMoves[shown];
    const move = photo.animate([{ transform: from }, { transform: to }], {
      duration: intervalMs,
      easing: 'linear',
      fill: 'both',
    });
    camera.current = move;
    return () => {
      // Hold the outgoing photograph in place through its crossfade.
      photo.style.transform = getComputedStyle(photo).transform;
      move.cancel();
      camera.current = null;
    };
  }, [shown, reduced]);

  useEffect(() => {
    if (paused || !visible || !tabActive) camera.current?.pause();
    else camera.current?.play();
  }, [shown, reduced, paused, visible, tabActive]);

  return (
    <>
      <div ref={layerRef} className="scroll-zoom scroll-zoom--hero absolute inset-x-0 bottom-0 h-[calc(100%-3.5rem-env(safe-area-inset-top))] sm:h-[calc(100%-4rem-env(safe-area-inset-top))]">
        <div className="scroll-zoom__layer">
        {scenes.map((scene, i) => (i === 0 || i === requested || ready.includes(i)) && (
          <img key={scene.file} src={`/assets/collection-v2/${scene.file}.webp`}
            alt={i === shown ? localize(scene.alt, locale) : ''} aria-hidden={i !== shown}
            onLoad={() => setReady((previous) => previous.includes(i) ? previous : [...previous, i])}
            onError={() => { if (i === requested && i !== shown) setRequested(shown); }}
            className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-700 ${scene.crop} ${i === shown ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        </div>
      </div>
      <div role="group" aria-label={locale === 'ar' ? 'صور الحملة' : 'Campaign photographs'}
        className="campaign-controls absolute right-4 top-[calc(4.3rem+env(safe-area-inset-top))] z-10 flex items-center sm:top-[calc(5rem+env(safe-area-inset-top))] lg:top-[calc(6rem+env(safe-area-inset-top))]">
        {scenes.map((scene, i) => (
          <button key={scene.file} type="button" aria-label={localize(scene.title, locale)} aria-pressed={i === shown}
            onClick={() => setRequested(i)}
            className="campaign-controls__button">
            <span aria-hidden="true" className="campaign-controls__mark" />
          </button>
        ))}
        {!reduced && (
          <button type="button" aria-label={paused ? (locale === 'ar' ? 'استئناف عرض الصور' : 'Resume slideshow') : (locale === 'ar' ? 'إيقاف عرض الصور مؤقتاً' : 'Pause slideshow')}
            onClick={() => { if (!paused) setRequested(shown); setPaused(!paused); }}
            className="campaign-controls__button">
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
    </>
  );
}
