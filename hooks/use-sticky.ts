import { type RefObject, useLayoutEffect, useState } from 'react';

export type StickyState = { isSticky: boolean; animate: boolean } | null;

const STUCK_MARGIN_PX = 1;

export function useStickyState<T extends HTMLElement>(ref: RefObject<T>): StickyState {
  const [state, setState] = useState<StickyState>(null);

  useLayoutEffect(() => {
    const current = ref.current;

    setState({
      isSticky: current.getBoundingClientRect().top < STUCK_MARGIN_PX,
      animate: false,
    });

    const observer = new IntersectionObserver(
      ([entry]) => setState({ isSticky: (entry?.intersectionRatio ?? 1) < 1, animate: true }),
      { threshold: [1], rootMargin: `-${STUCK_MARGIN_PX}px 0px 0px 0px` },
    );
    observer.observe(current);

    return () => observer.disconnect();
  }, [ref]);

  return state;
}
