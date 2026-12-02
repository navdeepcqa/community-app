import { Injectable } from '@angular/core';
import { createNativeLocation, createNativeRootScope, nativeLegacyService } from './native-legacy';

/**
 * Access to the AngularJS side of the hybrid while it exists (S1–S9).
 *
 * The AppModule hands over the AngularJS `$injector` right after `UpgradeModule.bootstrap`. Angular code uses this
 * bridge only for things that still live in AngularJS during the hybrid:
 * - `$location`, so migrated screens navigate through the legacy ngRoute router (same `#/` URLs);
 * - `$rootScope` events and state that legacy screens read (`errorDetails`, `permissionsChanged`, `$translateChangeSuccess`);
 * - the legacy `dateFilter` (locale-aware through tmhDynamicLocale) for exact date output.
 *
 * Everything degrades to a no-op when no injector is attached (unit tests, and after S10 removes AngularJS).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AngularJsInjector = { get(name: string): any };

@Injectable({ providedIn: 'root' })
export class LegacyBridgeService {
  private injector: AngularJsInjector | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nativeRoot: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nativeLoc: any = null;
  /** S10: serve Angular-native stand-ins when no AngularJS injector is attached (set by the standalone bootstrap). */
  nativeFallback = false;
  /** S10: how native `$rootScope.$apply` refreshes the views (the standalone bootstrap passes `ApplicationRef.tick`). */
  nativeTick: () => void = () => undefined;
  /** S10: resolves the remaining legacy service names (SessionManager, $http, $translate, …) natively. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nativeInjector: { get(name: string): any } | null = null;
  /** S10: the shell's scope (MainController), the parent scope of every screen once ng-view is gone. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  shellScope: any = null;

  /** The native `$rootScope` / `$location` (created on first use, shared with the native injector). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nativeRootScope(): any {
    this.ensureNative();
    return this.nativeRoot;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nativeLocation(): any {
    this.ensureNative();
    return this.nativeLoc;
  }
  private ensureNative(): void {
    if (!this.nativeRoot) {
      this.nativeRoot = createNativeRootScope(() =>
        queueMicrotask(() => {
          try {
            this.nativeTick();
          } catch {
            /* already ticking */
          }
        }),
      );
      this.nativeLoc = createNativeLocation();
    }
  }

  attach(injector: AngularJsInjector): void {
    this.injector = injector;
  }

  /** True once services can be resolved: the AngularJS injector (hybrid) or the native layer (S10). */
  get attached(): boolean {
    return this.injector !== null || this.nativeFallback;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get<T = any>(name: string): T | null {
    if (this.injector) {
      return this.injector.get(name) as T;
    }
    if (!this.nativeFallback) {
      return null;
    }
    this.ensureNative();
    const builtin = nativeLegacyService(name, this.nativeRoot, this.nativeLoc);
    if (builtin !== null) {
      return builtin as T;
    }
    return (this.nativeInjector?.get(name) ?? null) as T;
  }

  /** Runs `fn` against `$rootScope` inside an AngularJS digest. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withRootScope(fn: (rootScope: any) => void): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rootScope = this.get<any>('$rootScope');
    if (!rootScope) {
      return;
    }
    if (rootScope.$$phase) {
      fn(rootScope);
    } else {
      rootScope.$applyAsync(() => fn(rootScope));
    }
  }

  /** Subscribes to a `$rootScope` event. Returns the unsubscribe function. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, handler: (...args: any[]) => void): () => void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rootScope = this.get<any>('$rootScope');
    return rootScope ? rootScope.$on(event, handler) : () => undefined;
  }

  broadcast(event: string, ...args: unknown[]): void {
    this.withRootScope((rootScope) => rootScope.$broadcast(event, ...args));
  }

  /** Navigates through the legacy router, exactly like `$location.path(path)` in the old controllers. */
  navigate(path: string): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const location = this.get<any>('$location');
    if (location) {
      this.withRootScope(() => location.path(path));
    } else {
      window.location.hash = '#' + path;
    }
  }

  /** Reloads the current legacy route (`$route.reload()`). */
  reloadRoute(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const route = this.get<any>('$route');
    if (route) {
      this.withRootScope(() => route.reload());
    } else {
      window.location.reload();
    }
  }

  /**
   * The AngularJS scope an element lives in (the route's ng-view scope, which inherits MainController helpers such as
   * `searchCriteria`/`saveSC`). Needs AngularJS debug info, which the legacy app keeps enabled.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scopeOf(element: Element): any {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ng = (window as any).angular;
    if (!this.injector || !ng?.element) {
      // S10: no AngularJS — every screen's parent scope is the shell (MainController).
      return this.shellScope;
    }
    const scope = ng.element(element).scope?.();
    return scope ?? null;
  }

  /** The legacy `dateFilter`, or null when AngularJS is not attached. */
  dateFilter(): ((value: Date, format: string) => string) | null {
    return this.get('dateFilter');
  }
}
