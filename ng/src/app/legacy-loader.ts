/**
 * Checks that the legacy AngularJS (Mifos X community-app) application is loaded, from inside the Angular 22 shell.
 *
 * Since slice S0b the Angular CLI bundles the legacy libraries and sources as ordered global scripts
 * (`scripts.js`, list in ng/tools/legacy-scripts.mjs). The host page loads, in this order and all deferred:
 *   polyfills.js (zone.js) → scripts.js (jQuery, AngularJS 1.8.3, libraries, mifosX modules) → main.js (this shell).
 * So when the shell starts, AngularJS and every `MifosX_Application` component are already registered, and the
 * AngularJS code was evaluated after zone.js (required by @angular/upgrade's UpgradeModule).
 * RequireJS, the legacy loader and the `mifos-legacy-ready` handshake of slice S0a are gone.
 */

export const LEGACY_ANGULARJS_MODULE = 'MifosX_Application';

export interface HybridWindow extends Window {
  angular?: unknown;
  mifosX?: { ng?: unknown };
}

/** The AngularJS global loaded by the legacy scripts (window.angular). Throws if it is missing. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function legacyAngularJs(win: HybridWindow): any {
  const ng = win.angular as { version?: { full?: string } } | undefined;
  if (!ng || !ng.version) {
    throw new Error('AngularJS global (window.angular) is missing: the legacy scripts (scripts.js) did not load');
  }
  return ng;
}

/**
 * Resolves when the legacy app is registered (window.angular and the mifosX module registry are present).
 * Rejects with a clear error otherwise, for example when scripts.js failed to load.
 */
export function loadLegacyApp(win: HybridWindow): Promise<void> {
  try {
    legacyAngularJs(win);
    if (!win.mifosX || !win.mifosX.ng) {
      throw new Error('Legacy Mifos X modules (window.mifosX) are missing: the legacy scripts (scripts.js) did not load');
    }
    return Promise.resolve();
  } catch (error) {
    return Promise.reject(error);
  }
}
