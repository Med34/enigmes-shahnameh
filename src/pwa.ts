// Service worker registration, and updates the player chooses to apply.
// A new version installs in the background and waits (no skipWaiting): nothing ever reloads by itself.
// Once it is installed, `onUpdateReady` receives a function that lets it take over and reloads the page.

export interface PwaOptions {
  url: string;
  scope: string;
  /** Called once a new version is installed and waiting (never on the first install). */
  onUpdateReady: (apply: () => void) => void;
  reload?: () => void;
  doc?: Document;
}

export async function registerServiceWorker(sw: ServiceWorkerContainer, opts: PwaOptions): Promise<ServiceWorkerRegistration> {
  const reload = opts.reload ?? (() => location.reload());
  const doc = opts.doc ?? document;
  const reg = await sw.register(opts.url, { scope: opts.scope });

  const apply = () => {
    let reloading = false;
    sw.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      reload();
    });
    // The generated service worker skips waiting on this message.
    reg.waiting?.postMessage({ type: 'SKIP_WAITING' });
  };

  let offered = false;
  const offer = () => {
    // No controller: this is the first install, there is nothing to update.
    if (offered || !sw.controller || !reg.waiting) return;
    offered = true;
    opts.onUpdateReady(apply);
  };

  offer();
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => {
      if (w.state === 'installed') offer();
    });
  });
  // An app left open for days would otherwise only look for a new version at launch.
  doc.addEventListener('visibilitychange', () => {
    if (!doc.hidden) reg.update().catch(() => {}); // offline: look again next time
  });
  return reg;
}
