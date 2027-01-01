import { useEffect, useState, useSyncExternalStore } from 'react';

/** Starts the service worker and reports when a new version is waiting. */
export function useAppUpdate(): (() => void) | null {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let stopped = false;
    // Checked once, now: on a first visit the new worker can take control before we hear it is installed.
    const firstVisit = !navigator.serviceWorker.controller;
    let registration: ServiceWorkerRegistration | undefined;

    const notice = (worker: ServiceWorker | null) => {
      if (worker && !firstVisit && !stopped) setWaiting(worker);
    };
    const checkAgain = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => undefined);
    };

    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then((found) => {
        registration = found;
        notice(found.waiting);
        found.addEventListener('updatefound', () => {
          const worker = found.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed') notice(worker);
          });
        });
      })
      .catch((error: unknown) => console.warn('Offline use could not be set up', error));
    document.addEventListener('visibilitychange', checkAgain);

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', checkAgain);
    };
  }, []);

  if (!waiting) return null;
  return () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    waiting.postMessage('today-update-now');
  };
}

function onConnectionChange(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** One plain sentence about using the app offline. */
export function useOfflineStatus(): string {
  const online = useSyncExternalStore(onConnectionChange, () => navigator.onLine);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let stopped = false;
    void navigator.serviceWorker?.ready.then(() => !stopped && setSaved(true));
    return () => {
      stopped = true;
    };
  }, []);
  if (!online) return 'You’re offline. Everything here still works.';
  return saved ? 'Ready to use offline.' : 'Not saved for offline use yet. Keep this open for a moment.';
}
