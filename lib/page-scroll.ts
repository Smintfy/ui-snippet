// Inlined into the HTML as a string, so it can't reference anything outside its own body.
export function keepPageScroll() {
  const scroller = document.querySelector<HTMLElement>('[data-scroller]');
  if (!scroller || getComputedStyle(scroller).overflowY === 'visible') return;

  const key = `scroll:${location.pathname}`;
  try {
    const [navigation] = performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[];
    if (navigation?.type === 'reload' || navigation?.type === 'back_forward') {
      scroller.scrollTop = Number(sessionStorage.getItem(key));
    }
    addEventListener('pagehide', () => sessionStorage.setItem(key, String(scroller.scrollTop)));
  } catch {}

  const scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
  document.addEventListener('keydown', (event) => {
    if (document.activeElement === document.body && scrollKeys.includes(event.key)) {
      scroller.focus({ preventScroll: true });
    }
  });
}
