/**
 * Loads the legacy AngularJS (Mifos X community-app) application from inside the Angular 22 shell.
 *
 * The production index.html keeps the legacy RequireJS entry as an inert placeholder:
 *   <script type="text/x-mifos-legacy" data-main="scripts/loader.<hash>.js" data-src="bower_components/requirejs/require.js"></script>
 * Angular injects the real RequireJS script from it, so zone.js and Angular are always loaded first and the
 * AngularJS code runs inside the Angular zone (required by @angular/upgrade's UpgradeModule).
 *
 * The legacy loader (app/scripts/loader*.js) signals readiness instead of calling angular.bootstrap when
 * `window.mifosNgHybrid` is set: it sets `window.__mifosLegacyReady = true` and dispatches `mifos-legacy-ready`.
 */

export const LEGACY_PLACEHOLDER_SELECTOR = 'script[type="text/x-mifos-legacy"]';
export const LEGACY_READY_EVENT = 'mifos-legacy-ready';
export const LEGACY_ANGULARJS_MODULE = 'MifosX_Application';

export interface LegacyBoot {
  /** RequireJS data-main (the legacy loader module). */
  main: string;
  /** URL of require.js. */
  src: string;
}

export interface HybridWindow extends Window {
  mifosNgHybrid?: boolean;
  __mifosLegacyReady?: boolean;
  angular?: unknown;
}

/** The AngularJS global that RequireJS loaded (window.angular). Throws if the legacy app did not provide it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function legacyAngularJs(win: HybridWindow): any {
  const ng = win.angular as { version?: { full?: string } } | undefined;
  if (!ng || !ng.version) {
    throw new Error('AngularJS global (window.angular) is missing after the legacy app loaded');
  }
  return ng;
}

export function readLegacyBoot(doc: Document): LegacyBoot {
  const placeholder = doc.querySelector<HTMLScriptElement>(LEGACY_PLACEHOLDER_SELECTOR);
  const main = placeholder?.getAttribute('data-main');
  const src = placeholder?.getAttribute('data-src');
  if (!main || !src) {
    throw new Error('Legacy app entry not found: expected ' + LEGACY_PLACEHOLDER_SELECTOR + ' with data-main and data-src');
  }
  return { main, src };
}

/**
 * Injects require.js for the legacy app and resolves once the legacy components are registered
 * (before AngularJS is bootstrapped). Rejects if the script fails to load or readiness is not signalled in time.
 */
export function loadLegacyApp(doc: Document, win: HybridWindow, timeoutMs = 60000): Promise<void> {
  const boot = readLegacyBoot(doc);
  win.mifosNgHybrid = true;

  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) {
        return;
      }
      settled = true;
      win.clearTimeout(timer);
      win.removeEventListener(LEGACY_READY_EVENT, onReady);
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };
    const onReady = () => finish();
    const timer = win.setTimeout(
      () => finish(new Error('Legacy app did not signal ' + LEGACY_READY_EVENT + ' within ' + timeoutMs + ' ms')),
      timeoutMs,
    );

    if (win.__mifosLegacyReady) {
      finish();
      return;
    }
    win.addEventListener(LEGACY_READY_EVENT, onReady);

    const script = doc.createElement('script');
    script.type = 'text/javascript';
    script.setAttribute('data-main', boot.main);
    script.src = boot.src;
    script.onerror = () => finish(new Error('Failed to load legacy loader ' + boot.src));
    doc.body.appendChild(script);
  });
}
