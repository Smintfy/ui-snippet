import { type RefObject, useLayoutEffect, useState } from 'react';

// null until the element is measured on the client. `animate` is false for the first measurement, so a reload that restores a scrolled page shows the stuck state at once instead of fading it in over the content.
export type StickyState = { isSticky: boolean; animate: boolean } | null;

export function useStickyState<T extends HTMLElement>(ref: RefObject<T>): StickyState {
  const [state, setState] = useState<StickyState>(null);

  useLayoutEffect(() => {
    const current = ref.current;

    // The element sticks 1px above the viewport, so it's stuck exactly when its top is above the viewport.
    setState({ isSticky: current.getBoundingClientRect().top < 0, animate: false });

    const observer = new IntersectionObserver(
      ([entry]) => setState({ isSticky: (entry?.intersectionRatio ?? 1) < 1, animate: true }),
      { threshold: [1] },
    );
    observer.observe(current);

    return () => observer.disconnect();
  }, [ref]);

  return state;
}
