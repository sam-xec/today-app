import { useEffect, useState, useSyncExternalStore } from 'react';

/** Starts the service worker. Returns a function that updates the app when a new version is ready. */
export function useAppUpdate(): (() => void) | null {
  const [ready, setReady] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const workers = navigator.serviceWorker;
    let stopped = false;
    let registration: ServiceWorkerRegistration | undefined;
    /** On a first visit, the worker being installed is this version, not an update. */
    let firstWorker: ServiceWorker | null = null;
    let controlled = Boolean(workers.controller);

    const offer = (worker: ServiceWorker | null) => {
      if (worker && worker !== firstWorker && !stopped) setReady(worker);
    };
    const onControllerChange = () => {
      // The first time is only the first visit's worker starting. After that, another tab updated.
      if (controlled) offer(workers.controller);
      controlled = true;
    };
    const checkAgain = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => undefined);
    };

    workers
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then((found) => {
        registration = found;
        const watch = (worker: ServiceWorker | null) =>
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed') offer(worker);
          });
        if (!controlled) firstWorker = found.installing ?? found.waiting ?? found.active;
        offer(found.waiting);
        watch(found.installing);
        found.addEventListener('updatefound', () => watch(found.installing));
      })
      .catch((error: unknown) => console.warn('Offline use could not be set up', error));
    workers.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', checkAgain);

    return () => {
      stopped = true;
      workers.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', checkAgain);
    };
  }, []);

  if (!ready) return null;
  return () => {
    // Another tab may have switched to it already, and then a reload is all that is needed.
    if (ready.state !== 'installed') return location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    ready.postMessage('today-update-now');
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
