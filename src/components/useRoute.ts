import { useEffect, useRef, useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The current screen, from the part of the address after "#/". */
export function useRoute(): string {
  const route = useSyncExternalStore(subscribe, () => location.hash.replace(/^#\/?/, '') || 'today');
  useEffect(() => {
    // Braces matter: scrollTo can return a promise, and React would treat that as a clean-up function.
    window.scrollTo(0, 0);
  }, [route]);

  // Tell screen reader and keyboard users they are on a new screen. Changing week is not a new screen.
  const screen = route.replace(/\/\d{4}.*$/, '');
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    const heading = document.querySelector('h1');
    if (!heading) return;
    document.title = screen === 'today' ? 'Today' : `${heading.textContent} · Today`;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [screen]);
  return route;
}
