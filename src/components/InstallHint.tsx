/** True in Safari on an iPhone or iPad, before the app is on the Home Screen. */
function canInstallOnIos(): boolean {
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !matchMedia('(display-mode: standalone)').matches;
}

export function InstallHint() {
  if (!canInstallOnIos()) return null;
  return (
    <section className="suggestion" aria-label="Install">
      <p>
        <strong>Install this first.</strong> Tap Share, then Add to Home Screen. The installed app keeps its own data,
        so anything you add here in the browser won’t be in it.
      </p>
    </section>
  );
}
