import { Directive, ElementRef, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { PermissionService } from '../../core/permission.service';
import { ResourceFactory, resourceProxy } from '../../core/resource-factory.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

/**
 * Base class for the S3 screens ported from AngularJS controllers.
 *
 * It gives each screen the same helpers the legacy controllers had injected, so the port stays line-for-line close to
 * the baseline behaviour:
 * - `resourceFactory.<name>.<action>(params, body)` → the same HTTP requests as the legacy ResourceFactory;
 * - `location.path(p)` / `location.search()` → the legacy `$location` (same `#/` URLs);
 * - `searchCriteria` / `saveSC()` → MainController's search memory (same storage key);
 * - `hasPermission`, `translate`, `pager` (dir-paginate page), `dateFormat()`, `locale()`.
 * Templates keep the legacy markup (ids, names, classes) so existing locators and tests keep working.
 */
@Directive()
export abstract class LegacyScreen {
  protected readonly bridge = inject(LegacyBridgeService);
  protected readonly storage = inject(LocalStorageService);
  protected readonly permissionService = inject(PermissionService);
  protected readonly translateService = inject(TranslateService);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly resourceFactory: Any = resourceProxy(inject(ResourceFactory));

  /**
   * The screen's own `scope.errorDetails` (client-side validation messages). `undefined` = show API errors, exactly like
   * the legacy `<api-validate>` reading `errorDetails` through the scope chain.
   */
  errorDetails: Any = undefined;

  /** dir-paginate current page (1-based). */
  pager = { page: 1 };

  readonly location = {
    /** `$location.path(p)`; the result supports the legacy `.search({…})` chaining. */
    path: (p: string) => {
      this.bridge.navigate(p);
      return {
        search: (q: Record<string, Any>) => {
          const loc = this.bridge.get<Any>('$location');
          if (loc) this.bridge.withRootScope(() => loc.search(q));
        },
      };
    },
    search: (): Record<string, Any> => this.bridge.get<Any>('$location')?.search() ?? {},
    url: (u: string) => {
      const loc = this.bridge.get<Any>('$location');
      if (loc) {
        this.bridge.withRootScope(() => loc.url(u));
      } else {
        window.location.hash = '#' + u;
      }
    },
  };

  /** MainController's `searchCriteria` (in-memory object, persisted under the `searchCriteria` key). */
  get searchCriteria(): Record<string, Any> {
    const scope = this.bridge.scopeOf(this.host.nativeElement);
    if (scope?.searchCriteria) {
      return scope.searchCriteria;
    }
    this.fallbackCriteria ??= ((): Record<string, Any> => {
      const stored = this.storage.get<Record<string, Any>>('searchCriteria');
      return stored && typeof stored === 'object' ? stored : {};
    })();
    return this.fallbackCriteria;
  }
  private fallbackCriteria: Record<string, Any> | null = null;

  saveSC(): void {
    const scope = this.bridge.scopeOf(this.host.nativeElement);
    if (scope?.saveSC) {
      scope.saveSC();
    } else {
      this.storage.set('searchCriteria', this.searchCriteria);
    }
  }

  hasPermission(permission: string): boolean {
    return this.permissionService.has(permission);
  }

  /** The route's AngularJS scope (inherits MainController: `currentSession`, `logout()`, `df`, `changeLang()` …). */
  mainScope(): Any {
    return this.bridge.scopeOf(this.host.nativeElement);
  }

  /** `$rootScope` value. */
  rootScope<T = Any>(key: string): T | undefined {
    return this.bridge.get<Any>('$rootScope')?.[key];
  }

  /** User date format, like `scope.df`. */
  get df(): string {
    return this.storage.dateFormat();
  }

  /** Language code for the `locale` request field, like `scope.optlang.code`. */
  get localeCode(): string {
    return this.storage.languageCode();
  }

  /** The legacy `dateFilter` (exact baseline output), or a plain fallback. */
  dateFilter(value: Any, format: string): string {
    const f = this.bridge.dateFilter();
    if (!value) {
      return value;
    }
    if (f) {
      return f(value instanceof Date ? value : new Date(value), format);
    }
    return String(value);
  }

  instant(key: string, params?: Record<string, Any>): string {
    return this.translateService.instant(key, params);
  }

  /**
   * `<select ng-options>` equality: the legacy placeholder option (`value=""`) is selected for undefined/null/'' models,
   * like AngularJS, and options match by value.
   */
  readonly ngjsEq = (a: Any, b: Any): boolean => a === b || ((a === null || a === undefined || a === '') && (b === null || b === undefined || b === ''));

  private readonly regexCache = new Map<string, RegExp>();

  /** `ng-pattern="/…/"` literal: same (unanchored) RegExp test as AngularJS. */
  rx(source: string): RegExp {
    let r = this.regexCache.get(source);
    if (!r) {
      r = new RegExp(source);
      this.regexCache.set(source, r);
    }
    return r;
  }

  /** Puts focus on the first input, like the legacy `ng-autofocus="true"`. */
  protected autofocus(selector = 'input'): void {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }

  /** `$window.history.back()` / `window.history.back()` in the legacy controllers. */
  back(): void {
    window.history.back();
  }
}
