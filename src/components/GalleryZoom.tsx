import { Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useRef, useState } from 'react';
import { copy, localize } from '../data/content';
import type { Locale } from '../types';

interface GalleryZoomProps {
  readonly locale: Locale;
  readonly src: string;
  readonly alt: string;
}

const toolClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-pearl px-4 text-sm text-date focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper';

export function GalleryZoom({ locale, src, alt }: GalleryZoomProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageAreaRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const zoomCopy = copy.product.gallery;

  const handleOpen = () => {
    dialogRef.current?.showModal();
    setOpen(true);
  };

  return (
    <>
      <button type="button" className={`${toolClass} absolute bottom-3 start-3 z-10`} onClick={handleOpen}>
        <Maximize2 aria-hidden="true" size={16} />
        {localize(zoomCopy.fullscreen, locale)}
      </button>
      <dialog
        ref={dialogRef}
        aria-label={localize(zoomCopy.fullscreen, locale)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-ink text-pearl"
        onClose={(event) => {
          event.stopPropagation();
          setOpen(false);
          setZoomed(false);
        }}
      >
        {open && (
          <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
            <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <button type="button" className={toolClass} onClick={() => {
                imageAreaRef.current?.scrollTo(0, 0);
                setZoomed((current) => !current);
              }}>
                {zoomed ? <ZoomOut aria-hidden="true" size={18} /> : <ZoomIn aria-hidden="true" size={18} />}
                {localize(zoomed ? zoomCopy.zoomOut : zoomCopy.zoomIn, locale)}
              </button>
              <button type="button" className={toolClass} aria-label={localize(zoomCopy.closeZoom, locale)} onClick={() => dialogRef.current?.close()}>
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            <div
              ref={imageAreaRef}
              dir="ltr"
              role="region"
              aria-label={alt}
              className="overflow-auto overscroll-contain focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper"
              tabIndex={zoomed ? 0 : undefined}
            >
              <img
                src={src}
                alt={alt}
                className={`object-contain ${zoomed ? 'h-[200%] w-[200%] max-w-none' : 'h-full w-full'}`}
                draggable={false}
              />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
