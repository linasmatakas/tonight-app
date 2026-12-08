import { useEffect } from 'react';

interface SavedScrollStyles {
  bodyOverflow: string;
  bodyOverflowY: string;
  bodyPaddingRight: string;
  htmlOverflow: string;
  htmlOverflowY: string;
}

let activeLockCount = 0;
let savedStyles: SavedScrollStyles | undefined;

/**
 * Reference-counted scroll lock for modals, fullscreen maps, and overlays.
 * Locks both `<html>` and `<body>` with scrollbar width compensation to prevent
 * background scrolling and horizontal layout shift, even with overlapping overlays.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined' || typeof window === 'undefined') {
      return undefined;
    }

    if (activeLockCount === 0) {
      const html = document.documentElement;
      const { body } = document;
      const scrollBarWidth = Math.max(0, window.innerWidth - html.clientWidth);

      savedStyles = {
        bodyOverflow: body.style.overflow,
        bodyOverflowY: body.style.overflowY,
        bodyPaddingRight: body.style.paddingRight,
        htmlOverflow: html.style.overflow,
        htmlOverflowY: html.style.overflowY,
      };

      html.style.overflow = 'hidden';
      html.style.overflowY = 'hidden';
      body.style.overflow = 'hidden';
      body.style.overflowY = 'hidden';
      html.classList.add('modal-open');
      body.classList.add('modal-open');
      html.style.setProperty('--scrollbar-compensation', `${scrollBarWidth}px`);

      if (scrollBarWidth > 0) {
        body.style.paddingRight = `${scrollBarWidth}px`;
      }
    }

    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0 && savedStyles) {
        const html = document.documentElement;
        const { body } = document;

        html.style.overflow = savedStyles.htmlOverflow;
        html.style.overflowY = savedStyles.htmlOverflowY;
        body.style.overflow = savedStyles.bodyOverflow;
        body.style.overflowY = savedStyles.bodyOverflowY;
        body.style.paddingRight = savedStyles.bodyPaddingRight;
        html.classList.remove('modal-open');
        body.classList.remove('modal-open');
        html.style.removeProperty('--scrollbar-compensation');
        savedStyles = undefined;
      }
    };
  }, [locked]);
}
