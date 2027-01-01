import { useEffect, useSyncExternalStore } from 'react';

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
  return route;
}
