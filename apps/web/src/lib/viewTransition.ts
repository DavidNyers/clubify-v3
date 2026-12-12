import { flushSync } from 'react-dom';
import type { NavigateFunction } from 'react-router-dom';

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => {
    finished: Promise<void>;
  };
};

/**
 * Uses the native View Transitions API when available to morph smoothly
 * between Discover/Home cards and the Venue Detail Master-Detail view.
 */
export function transitionNavigate(
  navigate: NavigateFunction,
  to: string | number,
  heroEl?: HTMLElement | null,
) {
  const doc = document as ViewTransitionDoc;
  if (
    !doc.startViewTransition ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    if (typeof to === 'number') navigate(to);
    else navigate(to);
    return;
  }

  if (heroEl) {
    heroEl.style.viewTransitionName = 'venue-hero';
  }

  const transition = doc.startViewTransition(() => {
    flushSync(() => {
      if (typeof to === 'number') navigate(to);
      else navigate(to);
    });
  });

  if (heroEl) {
    transition.finished.finally(() => {
      heroEl.style.viewTransitionName = '';
    });
  }
}
