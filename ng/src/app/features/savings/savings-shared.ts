import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';
import { resourceUrl as coreResourceUrl, toJsonBody } from '../../core/api-url';
import { openLegacyModal } from '../../shared/legacy-modal';

/**
 * Module-local building blocks of the S11 savings screens (savings, deposits, GSIM, shares, standing instructions,
 * transfers): HTTP with the legacy request format, dialogs and the legacy paginator (URL rules, formatting and
 * navigation come from core/ and shared/).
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

// ---------------------------------------------------------------------------------------------------------------------
// HTTP: the same URLs, query strings and bodies as AngularJS `$resource` (ResourceFactoryProvider.js definitions)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * `$resource` URL for a savings resource template such as `/savingsaccounts/:accountId/:resourceType` (below
 * `/fineract-provider/api/v1`): path parameters substituted (missing ones dropped with their slash), the other
 * parameters as the query string (core/api-url.ts rules).
 */
export function resourceUrl(template: string, params: Params): string {
  return coreResourceUrl(API_VERSION_PATH + template, params);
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
