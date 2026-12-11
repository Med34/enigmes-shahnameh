import { expect, it, vi } from 'vitest';
import { registerServiceWorker } from '../src/pwa';

// Type-checked with the app config, which has no Node types: declare the little this test uses.
declare const process: {
  on(event: 'unhandledRejection', listener: (reason: unknown) => void): void;
  off(event: 'unhandledRejection', listener: (reason: unknown) => void): void;
};

// Minimal stand-ins for the service worker API: just the events and fields registerServiceWorker uses.
class FakeWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  offline = false;
  updateChecks = 0;
  // A plain function: a vi.fn would itself handle the rejected promise and hide a missing catch.
  update = () => {
    this.updateChecks++;
    return this.offline ? Promise.reject(new Error('offline')) : Promise.resolve();
  };
  /** A new version starts installing, then finishes and waits. */
  install(): FakeWorker {
    const w = new FakeWorker();
    this.installing = w;
    this.dispatchEvent(new Event('updatefound'));
    this.installing = null;
    this.waiting = w;
    w.become('installed');
    return w;
  }
}

class FakeContainer extends EventTarget {
  controller: object | null;
  reg = new FakeRegistration();
  register = vi.fn(async () => this.reg);
  constructor(controlled: boolean) {
    super();
    this.controller = controlled ? {} : null;
  }
}

class FakeDocument extends EventTarget {
  hidden = false;
  show() {
    this.hidden = false;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

async function setUp({ controlled = true, waiting = false } = {}) {
  const sw = new FakeContainer(controlled);
  if (waiting) sw.reg.waiting = new FakeWorker();
  const doc = new FakeDocument();
  const reload = vi.fn();
  const offers: Array<() => void> = [];
  await registerServiceWorker(sw as unknown as ServiceWorkerContainer, {
    url: '/base/sw.js',
    scope: '/base/',
    onUpdateReady: (apply) => offers.push(apply),
    reload,
    doc: doc as unknown as Document,
  });
  return { sw, doc, reload, offers };
}

it('registers the service worker for the app scope', async () => {
  const { sw } = await setUp();
  expect(sw.register).toHaveBeenCalledWith('/base/sw.js', { scope: '/base/' });
});

it('offers the update when a new version is already waiting at launch', async () => {
  const { offers } = await setUp({ waiting: true });
  expect(offers).toHaveLength(1);
});

it('offers the update once a new version finishes installing', async () => {
  const { sw, offers } = await setUp();
  expect(offers).toHaveLength(0);
  sw.reg.install();
  expect(offers).toHaveLength(1);
});

it('offers nothing on the first install, when no page is controlled yet', async () => {
  const { sw, offers } = await setUp({ controlled: false });
  sw.reg.install();
  expect(offers).toHaveLength(0);
});

it('applying asks the waiting version to take over, then reloads once it has, and only once', async () => {
  const { sw, reload, offers } = await setUp();
  const w = sw.reg.install();
  offers[0]();
  expect(w.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  expect(reload).not.toHaveBeenCalled();
  sw.dispatchEvent(new Event('controllerchange'));
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).toHaveBeenCalledTimes(1);
});

it('nothing reloads unless the player applies the update', async () => {
  const { sw, reload } = await setUp();
  sw.reg.install();
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).not.toHaveBeenCalled();
});

it('looks for a new version each time the app comes back to the foreground, even offline', async () => {
  const { sw, doc } = await setUp();
  const unhandled = vi.fn();
  process.on('unhandledRejection', unhandled);
  try {
    sw.reg.offline = true;
    doc.show();
    doc.show();
    await new Promise((r) => setTimeout(r, 10));
  } finally {
    process.off('unhandledRejection', unhandled);
  }
  expect(sw.reg.updateChecks).toBe(2);
  expect(unhandled).not.toHaveBeenCalled();
});
