import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { copy, localize } from '../data/content';
import { useModalScrollLock } from '../hooks/useModalScrollLock';
import type { Locale, LookbookLook } from '../types';

interface LookbookPlayerProps {
  readonly look: LookbookLook;
  readonly locale: Locale;
  readonly onClose: () => void;
}

export function LookbookPlayer({ look, locale, onClose }: LookbookPlayerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useModalScrollLock(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const retry = () => {
    const video = videoRef.current;
    if (!video) return;
    setFailed(false);
    video.load();
    void video.play().catch(() => {
      if (video.error) setFailed(true);
    });
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="lookbook-player-title"
      className="m-auto max-h-[100dvh] w-[min(100%,28rem)] max-w-full overflow-auto bg-date p-0 text-pearl backdrop:bg-black/80"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) dialogRef.current?.close(); }}
    >
      <header className="flex min-h-14 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
        <h2 id="lookbook-player-title" className="line-clamp-2 text-sm">{localize(look.alt, locale)}</h2>
        <button type="button" className="glass-action glass-action--smoke flex h-11 w-11 shrink-0 items-center justify-center focus-visible:outline"
          onClick={() => dialogRef.current?.close()} aria-label={localize(copy.lookbook.close, locale)}>
          <X size={21} aria-hidden="true" />
        </button>
      </header>
      <div className="bg-black pb-[env(safe-area-inset-bottom)]">
        <video ref={videoRef} controls playsInline autoPlay preload="metadata" poster={look.src} src={look.videoSrc}
          aria-label={localize(look.alt, locale)}
          className="mx-auto block aspect-[9/16] max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full object-contain"
          onError={() => setFailed(true)} />
        {failed && (
          <div className="p-4">
            <p role="alert" className="text-sm">{localize(copy.lookbook.playbackError, locale)}</p>
            <button type="button" onClick={retry} className="glass-action glass-action--smoke px-4 min-h-11 underline">{localize(copy.lookbook.retry, locale)}</button>
          </div>
        )}
      </div>
    </dialog>, document.body,
  );
}
