import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';
import { LocalStorageService } from '../../core/local-storage.service';
import { openLegacyModal } from '../../shared/legacy-modal';
import { NgjsPipe } from '../../shared/ngjs-pipes';

/**
 * Module-local building blocks of the S11 savings screens (savings, deposits, GSIM, shares, standing instructions,
 * transfers): HTTP with the legacy request format, date/locale formatting, navigation, dialogs and the legacy paginator.
 */

export type Id = number | string;

/** A Fineract enum option / code value (`{id, code, value}` or `{id, name}`). */
export interface EnumOption {
  id?: number;
  code?: string;
  value?: string;
  name?: string;
  description?: string;
}

/** Query or path parameters of a request; `null`/`undefined` values are left out, like `$resource`. */
export type Params = Record<string, unknown>;

/** `<select>` value equality used by the ported selects: an undefined or null model selects the empty option. */
export function sameValue(a: unknown, b: unknown): boolean {
  return a === b || (a == null && b == null);
}

// ---------------------------------------------------------------------------------------------------------------------
// HTTP: the same URLs, query strings and bodies as AngularJS `$resource` (ResourceFactoryProvider.js definitions)
// ---------------------------------------------------------------------------------------------------------------------

/** AngularJS `encodeUriQuery`. */
export function encodeQuery(val: string, pctEncodeSpaces = false): string {
  return encodeURIComponent(val)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%20/g, pctEncodeSpaces ? '%20' : '+');
}

function encodeSegment(val: string): string {
  return encodeQuery(val, true).replace(/%26/gi, '&').replace(/%3D/gi, '=').replace(/%2B/gi, '+');
}

function serializeValue(v: unknown): string {
  if (v !== null && typeof v === 'object') {
    return v instanceof Date ? v.toISOString() : JSON.stringify(v);
  }
  return String(v);
}

/** AngularJS `$httpParamSerializer`: sorted keys, null/undefined skipped, arrays repeated. */
export function serializeQuery(params: Params): string {
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined || typeof value === 'function') {
      continue;
    }
    for (const v of Array.isArray(value) ? value : [value]) {
      parts.push(encodeQuery(key) + '=' + encodeQuery(serializeValue(v)));
    }
  }
  return parts.join('&');
}

/**
 * `$resource` URL building for a template such as `/savingsaccounts/:accountId/:resourceType`: path parameters are
 * substituted (missing ones dropped with their slash), trailing slashes stripped, the other parameters go to the query.
 */
export function resourceUrl(template: string, params: Params): string {
  const names = new Set<string>();
  template.replace(/:(\w+)/g, (_m, name: string) => {
    names.add(name);
    return '';
  });
  let url = template;
  for (const name of names) {
    const val = params[name];
    if (val !== undefined && val !== null) {
      url = url.replace(new RegExp(':' + name + '(\\W|$)', 'g'), (_m, tail) => encodeSegment(String(val)) + tail);
    } else {
      url = url.replace(new RegExp('(/?):' + name + '(\\W|$)', 'g'), (_m, leading, tail) => (tail.charAt(0) === '/' ? tail : leading + tail));
    }
  }
  url = url.replace(/\/+$/, '') || '/';
  const query: Params = {};
  for (const [k, v] of Object.entries(params)) {
    if (!names.has(k)) {
      query[k] = v;
    }
  }
  const qs = serializeQuery(query);
  return API_VERSION_PATH + url + (qs ? '?' + qs : '');
}

/**
 * `$resource` `@field` parameter defaults: each named parameter not given explicitly is read from the request body
 * (e.g. savingsResource's `chargeId: '@chargeId'`), so the URL is exactly the legacy one.
 */
export function bodyDefaults(names: string[], body: unknown, params: Params): Params {
  const out: Params = {};
  const data = (body ?? {}) as Record<string, unknown>;
  for (const n of names) {
    out[n] = typeof data === 'object' ? data[n] : undefined;
  }
  return { ...out, ...params };
}

/** `angular.toJson` on a request body: keys starting with `$$` are left out. */
export function toJsonBody(data: unknown): unknown {
  if (data === undefined || data === null || typeof data !== 'object') {
    return data;
  }
  return JSON.parse(JSON.stringify(data, (key, v) => (key.startsWith('$$') ? undefined : v)));
}

/**
 * Requests of the savings API services. Errors are shown by `apiInterceptor` (`<mifos-api-validate>`); screens subscribe
 * with an error handler where the legacy controller had one, and otherwise ignore the failure, like `$resource`.
 */
@Injectable({ providedIn: 'root' })
export class SavingsHttp {
  private readonly http = inject(HttpClient);

  get<T>(template: string, params: Params = {}): Observable<T> {
    return this.http.get<T>(resourceUrl(template, params));
  }

  post<T>(template: string, params: Params, body: unknown = {}): Observable<T> {
    return this.http.post<T>(resourceUrl(template, params), toJsonBody(body));
  }

  put<T>(template: string, params: Params, body: unknown = {}): Observable<T> {
    return this.http.put<T>(resourceUrl(template, params), toJsonBody(body));
  }

  delete<T>(template: string, params: Params = {}): Observable<T> {
    return this.http.delete<T>(resourceUrl(template, params));
  }
}

/** Subscribes, ignoring the error (already shown by the API interceptor), like a `$resource` call without error callback. */
export function run<T>(source: Observable<T>, next: (value: T) => void, error?: (e: unknown) => void): void {
  source.subscribe({ next, error: error ?? (() => undefined) });
}

// ---------------------------------------------------------------------------------------------------------------------
// Formatting, navigation
// ---------------------------------------------------------------------------------------------------------------------

/** The user's date format and language, and the AngularJS `date` filter output (`dateFilter(value, df)`). */
@Injectable({ providedIn: 'root' })
export class LegacyFormat {
  private readonly storage = inject(LocalStorageService);
  private readonly ngjs = new NgjsPipe();

  /** legacy `df`. */
  df(): string {
    return this.storage.dateFormat();
  }

  /** legacy `optlang.code`. */
  locale(): string {
    return this.storage.languageCode();
  }

  /** `dateFilter(value, format ?? df)`. */
  date(value: unknown, format?: string): string {
    return this.ngjs.transform(value, 'date', format ?? this.df());
  }

  /** Any registered legacy filter (`$filter(name)(value, ...args)`). */
  filter(name: string, value: unknown, ...args: unknown[]): unknown {
    return this.ngjs.transform(value, name, ...args);
  }
}

/** `$location.path(...)` and `$route.reload()` on the Angular Router (hash routes `#/...`). */
@Injectable({ providedIn: 'root' })
export class SavingsNav {
  private readonly router = inject(Router);

  /** `$location.path(path)`. */
  go(path: string): void {
    this.router.navigateByUrl(path.startsWith('/') ? path : '/' + path);
  }

  /** `$location.path(path).search(query)`. */
  goWithQuery(path: string, query: Params): void {
    const qs = serializeQuery(query);
    this.go(path + (qs ? '?' + qs : ''));
  }

  /** `$location.path()`: the current path without the query. */
  path(): string {
    return this.router.url.split('?')[0];
  }

  /** `$route.reload()`: re-creates the current screen. */
  reload(): void {
    const url = this.router.url;
    this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Dialogs: `$uibModal.open({templateUrl})` with the dialog body as an `<ng-template let-m>` of the screen
// ---------------------------------------------------------------------------------------------------------------------

@Component({
  selector: 'mifos-savings-dialog',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NgTemplateOutlet],
  // UI Bootstrap focuses the dialog itself (not its first field, which would open a date picker): shared/legacy-modal.ts
  template: '<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: { $implicit: ctx }" /></div>',
})
export class SavingsDialogHostComponent {
  template: TemplateRef<unknown> | null = null;
  ctx: unknown = {};
}

/** A dialog's state and actions, bound by its template as `m`. */
export interface DialogRef {
  close(result?: unknown): void;
  dismiss(reason?: unknown): void;
}

@Injectable({ providedIn: 'root' })
export class SavingsDialogs {
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);

  /**
   * Opens `template` with `ctx` as the template's `m` (`let-m`); `build` receives the dialog handle and returns the
   * context, like a dialog controller filling its `$scope`.
   */
  open<C extends object>(template: TemplateRef<unknown> | undefined, build: (dialog: DialogRef) => C, size?: string): NgbModalRef {
    const ref = openLegacyModal(this.modals, SavingsDialogHostComponent, this.injector, { size, backdrop: true });
    ref.result.catch(() => undefined);
    const dialog: DialogRef = { close: (v) => ref.close(v), dismiss: (v) => ref.dismiss(v) };
    ref.componentInstance.template = template ?? null;
    ref.componentInstance.ctx = build(dialog);
    return ref;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// PaginatorService (services/Paginator.js)
// ---------------------------------------------------------------------------------------------------------------------

export interface Page<T> {
  totalFilteredRecords?: number;
  pageItems: T[];
}

/** Port of the legacy `PaginatorService.paginate(fetchFunction, pageSize)` object. */
export class Paginator<T> {
  hasNextVar = false;
  currentPageItems: T[] = [];
  currentOffset = 0;

  constructor(
    private readonly fetch: (offset: number, limit: number, done: (page: Page<T>) => void) => void,
    private readonly pageSize: number,
  ) {
    this.load();
  }

  next(): void {
    if (this.hasNextVar) {
      this.currentOffset += this.pageSize;
      this.load();
    }
  }

  previous(): void {
    if (this.hasPrevious()) {
      this.currentOffset -= this.pageSize;
      this.load();
    }
  }

  hasNext(): boolean {
    return this.hasNextVar;
  }

  hasPrevious(): boolean {
    return this.currentOffset !== 0;
  }

  private load(): void {
    this.fetch(this.currentOffset, this.pageSize, (items) => {
      this.currentPageItems = items.pageItems;
      this.hasNextVar = items.pageItems.length === this.pageSize;
    });
  }
}
