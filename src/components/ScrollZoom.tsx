import { type ReactNode, useRef } from 'react';
import { useScrollProgress, viewportProgress } from '../hooks/useScrollProgress';

interface ScrollZoomProps {
  readonly children: ReactNode;
  readonly className?: string;
  /** `span` for use inside a button, where a block element is not allowed. */
  readonly as?: 'div' | 'span';
}

/** Frames a photograph that pushes in slowly as it passes through the screen. */
export function ScrollZoom({ children, className = '', as: Tag = 'div' }: ScrollZoomProps) {
  const frameRef = useRef<HTMLDivElement & HTMLSpanElement>(null);
  useScrollProgress(frameRef, viewportProgress);

  return (
    <Tag ref={frameRef} className={`scroll-zoom ${className}`}>
      {children}
    </Tag>
  );
}
