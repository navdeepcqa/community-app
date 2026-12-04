import { Injectable, inject } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** The scope-shaped view of the shell that not-yet-rewritten screens read (see ShellComponent.scopeFacade). */
export type ShellScopeFacade = Record<string, unknown>;

/**
 * S11: the ONLY place the rewritten shell touches the compatibility layer, until phase B removes it. Everything here
 * is shared with code outside the shell that still runs on the bridge:
 * - `$rootScope` events (sign-in events broadcast by the login screen and AuthService, `eventFired` from the
 *   notification-refresh interceptor, `OnUserPreLogout` handled in app.config.ts) and `$rootScope.blockUI` (set by
 *   apiInterceptor);
 * - the `Authorization` header, which apiInterceptor reads from the native `$http` defaults (SessionService);
 * - `$templateCache['configJsonObj']`, read by the loan forms (features/loans/ui-config.ts);
 * - `$translate.use` (also broadcasts `$translateChangeSuccess` for the legacy translate pipe) and `tmhDynamicLocale`
 *   (the vendored AngularJS locale used by the `ngjs` date/number pipes);
 * - `shellScope`: the shell's state as a scope, the parent scope of every LegacyScreen screen.
 */
@Injectable({ providedIn: 'root' })
export class ShellBridge {
  private readonly bridge = inject(LegacyBridgeService);

  private rootScope(): any {
    return this.bridge.get<any>('$rootScope');
  }

  /** Subscribes to a `$rootScope` event; returns the unsubscribe function. */
  on(event: string, handler: (event: unknown, ...args: any[]) => void): () => void {
    return this.bridge.on(event, handler);
  }

  /** `$rootScope.$broadcast(event, ...args)`, synchronously (as MainController did). */
  broadcast(event: string, ...args: unknown[]): void {
    this.rootScope()?.$broadcast(event, ...args);
  }

  /** `$rootScope.blockUI` (the loading overlay while API requests run). */
  blockUI(): boolean {
    return !!this.rootScope()?.blockUI;
  }

  /** MainController put `setPermissions`/`hasPermission` on `$rootScope`; ported controllers may still call them. */
  exposeRootHelpers(setPermissions: (p: string[]) => void, hasPermission: (p: string) => boolean): void {
    const root = this.rootScope();
    if (root) {
      root.setPermissions = setPermissions;
      root.hasPermission = hasPermission;
    }
  }

  setAuthorization(key: string, isOauth: boolean): void {
    this.bridge.get<any>('HttpService')?.setAuthorization(key, isOauth);
  }

  cancelAuthorization(): void {
    this.bridge.get<any>('HttpService')?.cancelAuthorization();
  }

  /** UIConfigService.init: the UI configuration promise other screens read from `$templateCache`. */
  cacheUiConfig(config: Promise<unknown>): void {
    this.bridge.get<any>('$templateCache')?.put('configJsonObj', config);
  }

  /** angular-translate `$translate.use(code)` (native: ngx-translate + `$translateChangeSuccess`). */
  useLanguage(code: string): void {
    const result = this.bridge.get<any>('$translate')?.use(code);
    if (result && typeof result.catch === 'function') {
      result.catch(() => undefined);
    }
  }

  /** `tmhDynamicLocale.set(code)`: the locale data for AngularJS-identical dates and numbers. */
  setLocale(code: string): void {
    const result = this.bridge.get<any>('tmhDynamicLocale')?.set(code);
    if (result && typeof result.catch === 'function') {
      result.catch(() => undefined);
    }
  }

  publishScope(facade: ShellScopeFacade | null): void {
    this.bridge.shellScope = facade;
  }

  publishedScope(): unknown {
    return this.bridge.shellScope;
  }
}
