import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, shareReplay } from 'rxjs';
import { currentApiConfig } from '../../../core/api-config';
import { LocalStorageService } from '../../../core/local-storage.service';
import { NgjsPipe } from '../../../shared/ngjs-pipes';

/**
 * What the legacy loan and accounting controllers took from `$scope`/`$rootScope` for request bodies: the user's date
 * format (`scope.df`), the language code (`scope.optlang.code`) and the AngularJS `dateFilter`, whose output is
 * reproduced exactly (same vendored AngularJS date filter, same locale data) through the shared `ngjs` pipe.
 */
@Injectable({ providedIn: 'root' })
export class LegacyFormat {
  private readonly storage = inject(LocalStorageService);
  private readonly ngjs = new NgjsPipe();

  /** `scope.df`. */
  get df(): string {
    return this.storage.dateFormat();
  }

  /** `scope.optlang.code`. */
  get locale(): string {
    return this.storage.languageCode();
  }

  /**
   * `dateFilter(value, format)` as the legacy controllers called it: falsy values are returned as they are (so an
   * empty date leaves the key out of the JSON body), anything else is formatted as a Date.
   */
  date<T>(value: T, format: string = this.df): string | T {
    if (!value) {
      return value;
    }
    const d = value instanceof Date ? value : new Date(value as unknown as string);
    return this.ngjs.transform(d, 'date', format) as string;
  }

  /** `number` filter output (locale-aware like AngularJS). */
  number(value: unknown, fractionSize?: number): string {
    return this.ngjs.transform(value, 'number', fractionSize) as string;
  }

  /** `$filter(name)(value, ...args)` for the other AngularJS filters a controller used directly. */
  filter<T>(name: string, value: unknown, ...args: unknown[]): T {
    return this.ngjs.transform(value, name, ...args) as T;
  }
}

/** API host and tenant chosen at start-up (`$rootScope.hostUrl` / `$rootScope.tenantIdentifier`). */
export function apiHost(): { hostUrl: string; tenantIdentifier: string } {
  const api = currentApiConfig();
  return { hostUrl: api.host, tenantIdentifier: api.tenantId };
}

/**
 * `$location.path(p)` / `.search(q)` / `$route.reload()` on the Angular router (hash location, same `#/…` URLs).
 * A query object is serialised like the `$location.search(obj)` of the app (URLSearchParams: spaces as `+`).
 */
@Injectable({ providedIn: 'root' })
export class ScreenNav {
  private readonly router = inject(Router);

  go(path: string, query?: Readonly<Record<string, string | number | boolean | null | undefined>>): void {
    // like the hash-change navigation of `$location.path()` (Location.path() strips a trailing slash; the
    // trailing-slash parity handler puts it back for the routes declared with one)
    let p = path.startsWith('/') ? path : '/' + path;
    if (p.length > 1 && p.endsWith('/')) {
      p = p.slice(0, -1);
    }
    let url = p;
    if (!query && !p.includes('?')) {
      // `$location.path(p)` alone keeps the current query string (`#/a?x=1` → `#/b?x=1`), as on the baseline
      const hash = window.location.hash;
      const q = hash.indexOf('?');
      if (q >= 0 && q < hash.length - 1) {
        url = p + hash.slice(q);
      }
    } else if (query) {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) {
        if (v !== null && v !== undefined) {
          q.set(k, String(v));
        }
      }
      const qs = q.toString();
      url = p + (qs ? '?' + qs : '');
    }
    void this.router.navigateByUrl(url);
  }

  /** `$route.reload()`: the current screen is created again (fresh data), the address stays. */
  reload(): void {
    const url = this.router.url;
    void this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  /** The current route's query parameters (`$location.search()`). */
  search(): Record<string, string> {
    const hash = window.location.hash.replace(/^#!?/, '');
    const q = hash.indexOf('?');
    return q >= 0 ? Object.fromEntries(new URLSearchParams(hash.slice(q + 1)).entries()) : {};
  }

  back(): void {
    window.history.back();
  }
}

/** The UI display configuration (`scripts/config/UIconfig.json`) when it is enabled; `undefined` otherwise. */
export interface UiDisplayConfig {
  enableUIDisplayConfiguration?: boolean;
  uiDisplayConfigurations?: {
    loanAccount?: {
      isHiddenField?: Record<string, boolean>;
      isReadOnlyField?: Record<string, boolean>;
      isMandatory?: Record<string, boolean>;
    };
  };
}

/**
 * `uiConfigService.appendConfigToScope(scope)`: `response` is the UI display configuration when it enables itself.
 * The shell loads the same file once at start-up (UIConfigService.init); the loan forms read their own cached copy.
 */
@Injectable({ providedIn: 'root' })
export class UiDisplayConfigService {
  private readonly http = inject(HttpClient);
  private config$: Observable<UiDisplayConfig | null> | null = null;

  load(): Observable<UiDisplayConfig | null> {
    this.config$ ??= this.http.get<UiDisplayConfig>('scripts/config/UIconfig.json').pipe(
      catchError(() => of(null)),
      shareReplay(1),
    );
    return this.config$;
  }

  /** Calls `apply` with the configuration when it is enabled (like `scope.response = data`). */
  appendTo(apply: (config: UiDisplayConfig) => void): void {
    this.load().subscribe((data) => {
      if (data && data.enableUIDisplayConfiguration === true) {
        apply(data);
      }
    });
  }
}

/** `<select ng-options>` equality: the placeholder option (`value=""`) is selected for undefined/null/'' models. */
export const ngjsEq = (a: unknown, b: unknown): boolean =>
  a === b || ((a === null || a === undefined || a === '') && (b === null || b === undefined || b === ''));
