import { HttpParams } from '@angular/common/http';
import {
  Component,
  Directive,
  ElementRef,
  Injectable,
  Injector,
  TemplateRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { openLegacyModal } from '../../shared/legacy-modal';
import { NgjsPipe } from '../../shared/ngjs-pipes';

/**
 * S11 (reports): small Angular-native helpers shared by the Reports & misc. screens, replacing what the S4
 * compatibility base (`LegacyScreen`) provided: Router navigation with `$location.path` semantics, the
 * `$route.reload()` hop, `$resource`-style quiet subscriptions and UI Bootstrap template dialogs.
 */

/** Query parameters in AngularJS `$httpParamSerializer` order (sorted keys; null/undefined dropped). */
export function legacyParams(params: Record<string, unknown> | null | undefined): HttpParams {
  let out = new HttpParams();
  if (!params) {
    return out;
  }
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const v of value) {
        out = out.append(key, typeof v === 'object' ? JSON.stringify(v) : String(v));
      }
    } else {
      out = out.set(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
  }
  return out;
}

/**
 * `resource.action(params, success)` without an error callback: the failure is shown by `apiInterceptor`
 * (`<mifos-api-validate>`), so nothing is thrown to the console, exactly like the baseline.
 */
export function quiet<T>(obs: Observable<T>, next: (value: T) => void, error?: (e: unknown) => void): void {
  obs.subscribe({ next, error: error ?? (() => undefined) });
}

/** `$location` / `$route` for the screens: same `#/…` addresses, Angular Router underneath. */
@Injectable({ providedIn: 'root' })
export class ReportsNavigation {
  private readonly router = inject(Router);

  /** `$location.path(path)` (optionally `.search(query)`): one navigation to `#/path?query`. */
  go(path: string, query?: Record<string, unknown>): void {
    let url = path.startsWith('/') ? path : '/' + path;
    if (query) {
      const qs = Object.entries(query)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&');
      if (qs) {
        url += '?' + qs;
      }
    }
    void this.router.navigateByUrl(url);
  }

  /** The current path (`$location.path()`). */
  path(): string {
    return this.router.url.split('?')[0];
  }

  /** `$route.reload()`: re-creates the current screen (same transient hop as the app's native `$route`). */
  reload(): void {
    const url = this.router.url;
    void this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }
}

/** Marks an `<ng-template mifosModalTemplate="x.html" let-m>` as a dialog body (UI Bootstrap `templateUrl`). */
@Directive({ selector: 'ng-template[mifosModalTemplate]', standalone: true })
export class ReportModalTemplateDirective {
  readonly mifosModalTemplate = input.required<string>();
  readonly template = inject(TemplateRef);
}

/** The dialog body: same DOM as UI Bootstrap's (the template inside a focusable wrapper). */
@Component({
  selector: 'mifos-report-modal',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: '<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: { $implicit: ctx }" /></div>',
})
export class ReportModalHostComponent {
  template: TemplateRef<unknown> | null = null;
  ctx: unknown = {};
}

/** Handle of an open dialog (`$uibModalInstance`). */
export interface DialogHandle {
  close(result?: unknown): void;
  dismiss(reason?: unknown): void;
}

/** `$uibModal.open({templateUrl})` with the Bootstrap 3 look (shared/legacy-modal.ts). */
@Injectable({ providedIn: 'root' })
export class ReportDialogs {
  private readonly modals = inject(NgbModal);

  open<C extends object>(template: TemplateRef<unknown>, injector: Injector, build: (dialog: DialogHandle) => C): DialogHandle {
    const ref = openLegacyModal(this.modals, ReportModalHostComponent, injector, { backdrop: true });
    const handle: DialogHandle = {
      close: (v) => ref.close(v),
      dismiss: (v) => ref.dismiss(v),
    };
    ref.result.catch(() => undefined);
    ref.componentInstance.template = template;
    ref.componentInstance.ctx = build(handle);
    return handle;
  }
}

/** Port of directives/AutofocusDirective.js (`ng-autofocus="true"`). */
@Directive({ selector: '[mifosAutofocus]', standalone: true })
export class ReportAutofocusDirective {
  readonly mifosAutofocus = input<unknown>(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      if (this.mifosAutofocus() === true) {
        setTimeout(() => this.el.nativeElement.focus());
      }
    });
  }
}

/** Fineract local date `[y, m, d]` → `Date` (months are 1-based in the API). */
export function fromLocalDate(value: number[] | null | undefined): Date | null {
  return Array.isArray(value) && value.length >= 3 ? new Date(value[0], value[1] - 1, value[2]) : null;
}

/**
 * `<select ng-options>` value equality: like ngOptions, an undefined or null model selects the empty option
 * (`<option value="">`, rendered with `[ngValue]="null"`).
 */
export const legacyCompare = (a: unknown, b: unknown): boolean => a === b || (a == null && b == null);

/**
 * AngularJS `dateFilter(value, format)` with the app's locale data (through the shared `ngjs` pipe), for request
 * bodies and values the controllers formatted in code.
 */
@Injectable({ providedIn: 'root' })
export class LegacyDates {
  private readonly pipe = new NgjsPipe();

  format(value: unknown, format: string): string {
    return this.pipe.transform(value, 'date', format);
  }
}
