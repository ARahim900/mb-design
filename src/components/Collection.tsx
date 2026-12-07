import { copy, formatOmr, localize, products } from '../data/content';
import type { Locale, Product } from '../types';
import { ScrollZoom } from './ScrollZoom';

interface CollectionProps {
  readonly locale: Locale;
  readonly onProductOpen: (product: Product) => void;
}

export function Collection({ locale, onProductOpen }: CollectionProps) {
  return (
    <section id="collection" aria-labelledby="collection-title" className="scroll-mt-16 bg-pearl px-safe py-7 [--gutter:1rem] sm:py-12 sm:[--gutter:2rem] lg:py-16">
      <div className="mx-auto max-w-[1200px]">
        <h2 id="collection-title" className="display-heading mb-5 text-4xl sm:text-6xl">{localize(copy.collection.title, locale)}</h2>
        <div id="collection-grid" className="grid grid-cols-2 items-start gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-[1.3fr_1fr_1fr]">
          {products.map((product, index) => (
            <button
              key={product.id}
              type="button"
              className={`group min-w-0 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper ${index === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
              aria-labelledby={`${product.id}-name ${product.id}-price`}
              onClick={() => onProductOpen(product)}
            >
              {index === 0 ? (
                <ScrollZoom as="span" className="aspect-[5/4] bg-sand sm:aspect-[3/2] lg:aspect-[4/5]">
                  <img src={product.image} alt={localize(product.imageAlt, locale)} loading="lazy" decoding="async"
                    className="h-full w-full object-cover" style={{ objectPosition: '50% 12%' }} />
                </ScrollZoom>
              ) : (
                <span className="block aspect-[4/5] overflow-hidden bg-sand">
                  <img src={product.image} alt={localize(product.imageAlt, locale)} loading="lazy" decoding="async"
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.02]"
                    style={{ objectPosition: product.imagePosition }} />
                </span>
              )}
              <span className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2">
                <span id={`${product.id}-name`} className="font-display text-2xl sm:text-3xl">{localize(product.name, locale)}</span>
                <span id={`${product.id}-price`} className="text-xs tabular-nums">{formatOmr(product.priceOmr, locale)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
