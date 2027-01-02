import { Icon } from './Icon.tsx';

/** True in Safari on an iPhone or iPad, before the app is on the Home Screen. */
function canInstallOnIos(): boolean {
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !matchMedia('(display-mode: standalone)').matches;
}

export function InstallHint() {
  if (!canInstallOnIos()) return null;
  return (
    <section className="note" aria-label="Install">
      <Icon name="install" />
      <p>
        <strong>Install this first.</strong> Tap Share, then Add to Home Screen. The installed app keeps its own data,
        separate from this browser.
      </p>
    </section>
  );
}
