import { HybridWindow, LEGACY_READY_EVENT, legacyAngularJs, loadLegacyApp, readLegacyBoot } from './legacy-loader';

function addPlaceholder(main = 'scripts/loader.abc.js', src = 'bower_components/requirejs/require.js'): void {
  const el = document.createElement('script');
  el.type = 'text/x-mifos-legacy';
  el.setAttribute('data-main', main);
  el.setAttribute('data-src', src);
  document.head.appendChild(el);
}

describe('legacy-loader', () => {
  let win: HybridWindow;

  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    win = window as HybridWindow;
    delete win.mifosNgHybrid;
    delete win.__mifosLegacyReady;
  });

  it('reads data-main and data-src from the placeholder', () => {
    addPlaceholder();
    expect(readLegacyBoot(document)).toEqual({
      main: 'scripts/loader.abc.js',
      src: 'bower_components/requirejs/require.js',
    });
  });

  it('throws a clear error when the placeholder is missing', () => {
    expect(() => readLegacyBoot(document)).toThrow(/Legacy app entry not found/);
  });

  it('sets the hybrid flag, injects require.js and resolves on the ready event', async () => {
    addPlaceholder();
    const done = loadLegacyApp(document, win, 1000);

    expect(win.mifosNgHybrid).toBe(true);
    const injected = document.body.querySelector<HTMLScriptElement>('script[data-main]');
    expect(injected).not.toBeNull();
    expect(injected!.getAttribute('data-main')).toBe('scripts/loader.abc.js');
    expect(injected!.src).toContain('bower_components/requirejs/require.js');

    win.dispatchEvent(new Event(LEGACY_READY_EVENT));
    await expect(done).resolves.toBeUndefined();
  });

  it('resolves immediately when the legacy app already signalled readiness', async () => {
    addPlaceholder();
    win.__mifosLegacyReady = true;
    await expect(loadLegacyApp(document, win, 1000)).resolves.toBeUndefined();
    expect(document.body.querySelector('script[data-main]')).toBeNull();
  });

  it('rejects when readiness is not signalled in time', async () => {
    addPlaceholder();
    await expect(loadLegacyApp(document, win, 20)).rejects.toThrow(/did not signal mifos-legacy-ready/);
  });

  it('rejects when require.js fails to load', async () => {
    addPlaceholder();
    const done = loadLegacyApp(document, win, 1000);
    const injected = document.body.querySelector<HTMLScriptElement>('script[data-main]')!;
    injected.onerror!(new Event('error'));
    await expect(done).rejects.toThrow(/Failed to load legacy loader/);
  });
});

describe('legacyAngularJs', () => {
  it('returns window.angular when AngularJS is loaded', () => {
    const fake = { version: { full: '1.8.3' } };
    expect(legacyAngularJs({ angular: fake } as unknown as HybridWindow)).toBe(fake);
  });

  it('throws when AngularJS is missing', () => {
    expect(() => legacyAngularJs({} as HybridWindow)).toThrow(/AngularJS global/);
  });
});
