import { Menu, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copy, formatNumber, localize } from '../data/content';
import { useModalScrollLock } from '../hooks/useModalScrollLock';
import type { Locale } from '../types';
import { BrandWordmark } from './BrandWordmark';

interface HeaderProps {
  readonly locale: Locale;
  readonly cartCount: number;
  readonly onLocaleChange: (locale: Locale) => void;
  readonly onCartOpen: () => void;
}

export function Header({ locale, cartCount, onLocaleChange, onCartOpen }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const alternateLocale: Locale = locale === 'ar' ? 'en' : 'ar';
  const navLabel = localize(copy.nav.label, locale);
  const bagLabel = localize(copy.header.bag, locale);

  // The panel covers the page, so the page behind it must not scroll — otherwise a swipe
  // aimed at the menu drags the storefront underneath and the reader loses their place.
  useModalScrollLock(menuOpen);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  // Rotating to a tablet width hides the panel through `md:hidden` but would leave its scroll
  // lock applied, freezing the page. Close it with the breakpoint instead.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    desktop.addEventListener('change', handleChange);
    return () => desktop.removeEventListener('change', handleChange);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      data-menu-open={menuOpen || undefined}
      className="fixed bg-[#4c1425] inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] text-pearl"
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:border focus:border-copper focus:bg-date focus:px-4 focus:py-3 focus:text-sm focus:text-pearl"
      >
        {localize(copy.header.skip, locale)}
      </a>

      <div className="relative mx-auto grid h-14 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-safe [--gutter:0.75rem] sm:h-16 sm:[--gutter:1.5rem] lg:h-[72px] lg:[--gutter:2.5rem]">
        <div className="flex items-center justify-self-start">
          <button
            type="button"
            className="glass-action glass-action--smoke flex h-12 w-12 items-center justify-center focus-visible:outline md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={localize(menuOpen ? copy.header.menuClose : copy.header.menuOpen, locale)}
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            {menuOpen ? <X aria-hidden="true" size={24} strokeWidth={1.7} /> : <Menu aria-hidden="true" size={25} strokeWidth={1.7} />}
          </button>

          <nav className="hidden items-center gap-8 text-[13px] md:flex lg:gap-11" aria-label={navLabel}>
            <a className="glass-action glass-action--smoke nav-pill nav-link hover:text-copper" href="#collection">{localize(copy.nav.collection, locale)}</a>
            <a className="glass-action glass-action--smoke nav-pill nav-link hover:text-copper" href="#craft">{localize(copy.nav.craft, locale)}</a>
            <a className="glass-action glass-action--smoke nav-pill nav-link hover:text-copper" href="#story">{localize(copy.nav.about, locale)}</a>
          </nav>
        </div>

        <a
          href="#top"
          className="justify-self-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
          aria-label="MB Design"
        >
          <BrandWordmark compact tone="light" />
        </a>

        <div className="flex items-center justify-self-end gap-1 sm:gap-3">
          <button
            type="button"
            className="glass-action glass-action--smoke h-11 min-w-11 px-2 text-[13px] tracking-[0.06em] text-pearl transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
            onClick={() => onLocaleChange(alternateLocale)}
            aria-label={localize(copy.header.language, locale)}
            lang={alternateLocale}
          >
            {alternateLocale === 'ar' ? 'عربي' : 'EN'}
          </button>
          <button
            type="button"
            className="glass-action glass-action--smoke relative flex h-11 w-11 items-center justify-center text-pearl transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
            onClick={onCartOpen}
            aria-label={cartCount > 0 ? `${bagLabel} (${cartCount})` : bagLabel}
          >
            <ShoppingBag aria-hidden="true" size={23} strokeWidth={1.3} />
            {cartCount > 0 && (
              <span aria-hidden="true" className="absolute end-0 top-0 flex h-5 min-w-5 items-center justify-center bg-copper px-1 text-xs leading-none text-date lg:text-[10px]">
                {formatNumber(cartCount, locale)}
              </span>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <>
          {/* Absolute, not fixed: the header is already the fixed element, so `top-full` anchors
              the scrim to the bottom of the bar. A fixed child would resolve `top-full` against
              the viewport and land off-screen. Painted before the nav, so the nav sits above it. */}
          <div
            className="absolute inset-x-0 top-full h-[100dvh] touch-none bg-date/55 backdrop-blur-[2px] md:hidden"
            aria-hidden="true"
            onClick={closeMenu}
          />
          <nav
            id="mobile-navigation"
            className="absolute inset-x-0 top-full max-h-[calc(100svh-76px-env(safe-area-inset-top))] overflow-y-auto overscroll-contain border-y border-copper/60 bg-date px-safe py-3 shadow-[0_22px_50px_rgba(28,20,23,0.45)] [--gutter:1.25rem] md:hidden"
            aria-label={navLabel}
          >
            <div className="flex flex-col gap-2 text-xl font-medium">
              <a className="glass-action glass-action--smoke px-4 flex min-h-16 items-center justify-between gap-5 py-4 text-pearl transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper" href="#collection" onClick={closeMenu}>
                <span>{localize(copy.nav.collection, locale)}</span>
                <span aria-hidden="true" className="text-[10px] tracking-editorial text-copper">01</span>
              </a>
              <a className="glass-action glass-action--smoke px-4 flex min-h-16 items-center justify-between gap-5 py-4 text-pearl transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper" href="#craft" onClick={closeMenu}>
                <span>{localize(copy.nav.craft, locale)}</span>
                <span aria-hidden="true" className="text-[10px] tracking-editorial text-copper">02</span>
              </a>
              <a className="glass-action glass-action--smoke px-4 flex min-h-16 items-center justify-between gap-5 py-4 text-pearl transition-colors hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper" href="#story" onClick={closeMenu}>
                <span>{localize(copy.nav.about, locale)}</span>
                <span aria-hidden="true" className="text-[10px] tracking-editorial text-copper">03</span>
              </a>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
