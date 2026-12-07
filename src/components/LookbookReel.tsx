import { Maximize, Minimize, Pause, PictureInPicture2, Play, ShoppingBag, Volume2, VolumeX, X } from 'lucide-react';
import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react';
import { copy, formatOmr, localize } from '../data/content';
import type { Locale, LookbookLook, Product } from '../types';

type NativeFullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

interface LookbookReelProps {
  readonly locale: Locale;
  readonly look: LookbookLook;
  readonly product?: Product;
  readonly videoRef: RefObject<HTMLVideoElement>;
  readonly closeRef: RefObject<HTMLButtonElement>;
  readonly failed: boolean;
  readonly onClose: () => void;
  readonly onError: () => void;
  readonly onRetry: () => void;
  readonly onProductOpen: (product: Product) => void;
}

const controls = copy.lookbook.player;

function formatTime(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function LookbookReel({
  locale, look, product, videoRef, closeRef, failed, onClose, onError, onRetry, onProductOpen,
}: LookbookReelProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pictureInPicture, setPictureInPicture] = useState(false);
  const [controlsError, setControlsError] = useState(false);
  const canPictureInPicture = document.pictureInPictureEnabled && duration > 0;
  const canFullscreen = document.fullscreenEnabled || nativeFullscreen;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setNativeFullscreen(typeof (video as NativeFullscreenVideo).webkitEnterFullscreen === 'function');
    const fullscreenChange = () => setFullscreen(document.fullscreenElement === frameRef.current);
    const enterPictureInPicture = () => setPictureInPicture(true);
    const leavePictureInPicture = () => setPictureInPicture(false);

    document.addEventListener('fullscreenchange', fullscreenChange);
    video.addEventListener('enterpictureinpicture', enterPictureInPicture);
    video.addEventListener('leavepictureinpicture', leavePictureInPicture);
    return () => {
      document.removeEventListener('fullscreenchange', fullscreenChange);
      video.removeEventListener('enterpictureinpicture', enterPictureInPicture);
      video.removeEventListener('leavepictureinpicture', leavePictureInPicture);
    };
  }, [videoRef]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch((error: unknown) => {
        if (videoRef.current === video && !(error instanceof DOMException && error.name === 'AbortError')) onError();
      });
    } else {
      video.pause();
    }
  };

  const toggleFullscreen = async () => {
    setControlsError(false);
    try {
      if (fullscreen) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await frameRef.current?.requestFullscreen();
      else (videoRef.current as NativeFullscreenVideo | null)?.webkitEnterFullscreen?.();
    } catch {
      setControlsError(true);
    }
  };

  const togglePictureInPicture = async () => {
    const video = videoRef.current;
    if (!video) return;
    setControlsError(false);
    try {
      if (pictureInPicture) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      setControlsError(true);
    }
  };

  const updateDuration = (video: HTMLVideoElement) => {
    setDuration(Number.isFinite(video.duration) ? video.duration : 0);
  };
  const playbackPosition = Math.min(time, duration);
  const elapsed = formatTime(playbackPosition);
  const total = formatTime(duration);
  const progress = { '--reel-progress': `${duration > 0 ? playbackPosition / duration * 100 : 0}%` } as CSSProperties;

  return (
    <div ref={frameRef} className="look-reel">
      <video
        ref={videoRef}
        playsInline
        preload="auto"
        poster={look.src}
        src={look.videoSrc}
        aria-label={localize(look.alt, locale)}
        className="look-card__video absolute inset-0 h-full w-full object-cover"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => updateDuration(event.currentTarget)}
        onDurationChange={(event) => updateDuration(event.currentTarget)}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onEnded={onClose}
        onError={onError}
      />
      <div className="look-reel__top">
        <button ref={closeRef} type="button" className="look-reel__icon look-reel__top-button"
          aria-label={localize(copy.lookbook.close, locale)} onClick={onClose}>
          <X aria-hidden="true" size={21} />
        </button>
        <button type="button" className="look-reel__icon look-reel__top-button"
          aria-label={localize(muted ? controls.unmute : controls.mute, locale)}
          onClick={() => {
            const video = videoRef.current;
            if (video) video.muted = !video.muted;
          }}>
          {muted ? <VolumeX aria-hidden="true" size={19} /> : <Volume2 aria-hidden="true" size={19} />}
        </button>
      </div>
      <div className="look-reel__bottom">
        {failed ? (
          <div className="look-reel__notice">
            <p role="alert">{localize(copy.lookbook.playbackError, locale)}</p>
            <button type="button" className="min-h-11 underline" onClick={onRetry}>
              {localize(copy.lookbook.retry, locale)}
            </button>
          </div>
        ) : (
          <>
            {controlsError && <p role="status" className="look-reel__notice">{localize(controls.controlsError, locale)}</p>}
            <div role="group" aria-label={localize(controls.label, locale)} className="look-reel__controls" dir="ltr">
              <button type="button" className="look-reel__icon" aria-label={localize(paused ? controls.play : controls.pause, locale)}
                onClick={togglePlayback}>
                {paused ? <Play aria-hidden="true" size={18} /> : <Pause aria-hidden="true" size={18} />}
              </button>
              <input
                className="look-reel__seek"
                type="range"
                min={0}
                max={duration || 1}
                step="any"
                value={playbackPosition}
                disabled={duration === 0}
                style={progress}
                aria-label={localize(controls.seek, locale)}
                aria-valuetext={`${elapsed} / ${total}`}
                onChange={(event) => {
                  const video = videoRef.current;
                  if (!video) return;
                  video.currentTime = event.currentTarget.valueAsNumber;
                  setTime(video.currentTime);
                }}
              />
              <span className="look-reel__time" aria-hidden="true">{elapsed} / {total}</span>
              {canPictureInPicture && (
                <button type="button" className="look-reel__icon look-reel__pip" aria-label={localize(controls.pictureInPicture, locale)}
                  aria-pressed={pictureInPicture} onClick={togglePictureInPicture}>
                  <PictureInPicture2 aria-hidden="true" size={18} />
                </button>
              )}
              {canFullscreen && (
                <button type="button" className="look-reel__icon"
                  aria-label={localize(fullscreen ? controls.exitFullscreen : controls.fullscreen, locale)} onClick={toggleFullscreen}>
                  {fullscreen ? <Minimize aria-hidden="true" size={18} /> : <Maximize aria-hidden="true" size={18} />}
                </button>
              )}
            </div>
          </>
        )}
        {product && (
          <div className="look-reel__product">
            <img src={product.image} alt="" width={56} height={64} />
            <div className="min-w-0 text-sm">
              <p>{localize(product.name, locale)}</p>
              <p className="mt-1 tabular-nums">{formatOmr(product.priceOmr, locale)}</p>
            </div>
            <button type="button" className="look-reel__shop" onClick={() => onProductOpen(product)}>
              <ShoppingBag aria-hidden="true" size={17} />
              {localize(copy.lookbook.shopProduct, locale)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
