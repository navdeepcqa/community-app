import {
  ChangeDetectorRef,
  Component,
  Directive,
  DoCheck,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  QueryList,
  TemplateRef,
  ViewChild,
  ViewChildren,
  NgZone,
  inject,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LegacyResourceFactory } from '../../shared/legacy-resource';
import { LEGACY_RESOURCES as RESOURCES } from '../../core/legacy-resources';
import { openLegacyModal } from '../../shared/legacy-modal';
import { WizardComponent } from '../../shared/wizard.component';
import { ngCopy, ngEquals } from '../../shared/ng-core-lite';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Slice S4 runs each legacy product controller, ported unchanged, against its Angular component: the component is the
 * controller's `$scope`, and the AngularJS services the controller asked for are replaced by Angular-side equivalents
 * with the same calling conventions:
 *
 * | Legacy dependency | Here |
 * |---|---|
 * | `$scope` | the component (plus `$watch`/`$on`/`$broadcast`… run by Angular change detection) |
 * | `ResourceFactory` | {@link resourceShim}: same callback API, requests built by `LegacyResourceFactory` on HttpClient |
 * | `$routeParams` | the route parameters passed by `<mifos-route>` |
 * | `$location` | path changes through the legacy router (`LegacyBridgeService.navigate`) |
 * | `$uibModal` | ng-bootstrap modal showing the screen's `<ng-template mifosModalTemplate="x.html" let-m>` |
 * | `WizardHandler` | the screen's `<div mifosWizard>` |
 * | anything else (`dateFilter`, `$rootScope`, `$translate`, `$timeout`…) | the legacy service, while the hybrid runs |
 *
 * Properties the legacy views inherited from MainController's scope (`df`, `optlang`, `searchCriteria`, `saveSC`…) are
 * read through from the route scope until the controller assigns its own value, exactly like scope inheritance.
 * Templates bind to the same names as the legacy views, so the ported markup and logic stay line-for-line comparable.
 */
export const INHERITED = [
  'activity', 'currentSession', 'dateformat', 'df', 'dft', 'langs', 'leftnav', 'loggedInUserId', 'optlang',
  'response', 'saveSC', 'search', 'searchCriteria', 'searchScopes', 'setDf', 'updateDf', 'isActive', 'changeLang',
];

/** Marks an `<ng-template>` as the body of a legacy `$uibModal.open({templateUrl: 'id'})` dialog. */
@Directive({ selector: 'ng-template[mifosModalTemplate]', standalone: true })
export class ModalTemplateDirective {
  readonly mifosModalTemplate = input.required<string>();
  readonly template = inject(TemplateRef);
}

/** The dialog body: the legacy template rendered against the dialog's own scope (`let-m`). */
@Component({
  selector: 'mifos-legacy-modal',
  standalone: true,
  imports: [NgTemplateOutlet],
  // UI Bootstrap focuses the dialog itself (not its first field, which would open a date picker): shared/legacy-modal.ts
  template: '<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: { $implicit: scope }" /></div>',
})
export class LegacyModalHostComponent {
  template: TemplateRef<unknown> | null = null;
  scope: any = {};
}

/** Annotates a modal controller with its dependency names (kept through minification). */
export function annotate(fn: (...args: any[]) => void, names: string[]): any {
  (fn as any).$inject = names;
  return fn;
}

interface Watcher {
  get: (s: any) => any;
  listener: (n: any, o: any, s: any) => void;
  deep: boolean;
  last: any;
  init: boolean;
}

const UNSET = {};

@Directive()
export abstract class LegacyScreen implements OnInit, DoCheck, OnDestroy {
  [key: string]: any;

  /** All `$routeParams` of the current route. */
  readonly routeParams = input<Record<string, any> | null>(null);

  /** The legacy controller (ported source) and its dependency names, in order. */
  protected abstract readonly controllerFn: (...args: any[]) => void;
  protected abstract readonly controllerDeps: string[];

  @ViewChild(WizardComponent) wiz?: WizardComponent;
  @ViewChildren(ModalTemplateDirective) modalTemplates?: QueryList<ModalTemplateDirective>;

  /** The scope as seen by the templates: ported templates write `s.formData.x` for the legacy `formData.x`. */
  get s(): any {
    return this;
  }

  /**
   * `<select ng-options>` value equality: like ngOptions, an undefined or null model selects the empty option
   * (`<option value="">`, rendered with `[ngValue]="null"`).
   */
  readonly $cmp = (a: any, b: any): boolean => a === b || (a == null && b == null);

  /** Current page of a `dir-paginate` list (dirPagination's current page). */
  __pg = 1;

  /** rc-submit "attempted" flags per form name (`rc.<form>.attempted`). */
  attempted: Record<string, boolean> = {};

  protected readonly bridge = inject(LegacyBridgeService);
  private readonly rf = inject(LegacyResourceFactory);
  private readonly modals = inject(NgbModal);
  private readonly ngInjector = inject(Injector);
  private readonly host = inject<ElementRef<Element>>(ElementRef);
  private readonly watchers: Watcher[] = [];
  private readonly listeners: Record<string, ((...a: any[]) => void)[]> = {};
  private readonly shadow: Record<string, any> = {};

  private readonly cdr = inject(ChangeDetectorRef);
  private destroyed = false;

  constructor() {
    // Like a `$digest` after every async event: re-render whenever Angular's zone settles (HTTP responses, timers,
    // dialogs, user input). The screen is created inside the downgraded `<mifos-route>` host, whose view is driven by
    // AngularJS digests, so it is refreshed here explicitly.
    const sub = inject(NgZone).onMicrotaskEmpty.subscribe(() => {
      if (!this.destroyed) {
        this.cdr.detectChanges();
      }
    });
    this.$on('$destroy', () => sub.unsubscribe());
    for (const name of INHERITED) {
      Object.defineProperty(this, name, {
        configurable: true,
        enumerable: false,
        get: () => (name in this.shadow ? this.shadow[name] : this.parentScope()?.[name]),
        set: (v) => {
          this.shadow[name] = v;
        },
      });
    }
  }

  ngOnInit(): void {
    const deps = this.controllerDeps.map((name) => this.resolve(name));
    this.controllerFn(...deps);
  }

  ngDoCheck(): void {
    this.$digest();
  }

  ngOnDestroy(): void {
    this.$broadcast('$destroy');
    this.destroyed = true;
  }

  /** `angular.equals`/`copy`: the vendored AngularJS 1.8.3 implementations (S10 — no AngularJS runtime needed). */
  private ng(): any {
    return { equals: ngEquals, copy: ngCopy };
  }

  private parentScope(): any {
    // Hybrid: the AngularJS ng-view scope (inherits MainController); S10: the Angular shell (ShellComponent).
    const parent = this.bridge.scopeOf?.(this.host.nativeElement) ?? null;
    return parent === this ? null : parent;
  }

  private resolve(name: string): any {
    switch (name) {
      case '$scope':
      case 'scope':
        return this;
      case '$routeParams':
      case 'routeParams':
        return this.routeParams() ?? {};
      case 'ResourceFactory':
      case 'resourceFactory':
        return resourceShim(this.rf);
      case '$location':
      case 'location':
        return this.locationShim();
      case '$uibModal':
        return { open: (opts: any) => this.openModal(opts) };
      case 'WizardHandler':
        return { wizard: () => this.wiz };
      default:
        return this.bridge.get(name);
    }
  }

  private locationShim(): any {
    const $location = () => this.bridge.get<any>('$location');
    const shim: any = {
      path: (p?: string) => {
        if (p === undefined) {
          return $location()?.path() ?? '';
        }
        // Synchronous, so a chained `.search({...})` applies to the new path (`path(a).search(b)` = `#/a?b`); the native
        // $location writes the address once per turn, like the AngularJS digest did.
        const loc = $location();
        if (loc) loc.path(p);
        else this.bridge.navigate(p);
        return shim;
      },
      url: (u?: string) => {
        if (u === undefined) {
          return $location()?.url();
        }
        $location()?.url(u);
        return shim;
      },
      search: (...a: any[]) => {
        const out = $location()?.search(...a);
        return a.length ? shim : out;
      },
      // `$location.path(p).replace()`: the navigation already happened; nothing else to do (no history entry tweak).
      replace: () => shim,
      absUrl: () => $location()?.absUrl(),
      hash: (...a: any[]) => $location()?.hash(...a),
    };
    return shim;
  }

  // ----- $scope API -----
  $watch(expr: any, listener: (n: any, o: any, s: any) => void = () => undefined, deep = false): () => void {
    const get = typeof expr === 'function' ? expr : (s: any) => this.bridge.get<any>('$parse')?.(expr)(s);
    const w: Watcher = { get, listener, deep, last: UNSET, init: true };
    this.watchers.push(w);
    return () => this.watchers.splice(this.watchers.indexOf(w), 1);
  }

  $watchCollection(expr: any, listener: (n: any, o: any, s: any) => void): () => void {
    return this.$watch(expr, listener, true);
  }

  $on(event: string, fn: (...a: any[]) => void): () => void {
    (this.listeners[event] ??= []).push(fn);
    // Like an AngularJS child scope, also receive `$rootScope.$broadcast` (login events, permissionsChanged, …).
    const offRoot = event === '$destroy' ? () => undefined : this.bridge.on(event, fn);
    return () => {
      offRoot();
      this.listeners[event].splice(this.listeners[event].indexOf(fn), 1);
    };
  }

  $broadcast(event: string, ...args: any[]): void {
    for (const fn of this.listeners[event] ?? []) {
      fn({ name: event, targetScope: this }, ...args);
    }
  }

  $emit(event: string, ...args: any[]): void {
    this.$broadcast(event, ...args);
  }

  $apply(fn?: any): void {
    if (typeof fn === 'function') {
      fn(this);
    }
  }

  $evalAsync(fn?: any): void {
    Promise.resolve().then(() => this.$apply(fn));
  }

  /**
   * `ng-model` write: `$parse(expr).assign(scope, value, locals)`, which creates missing parent objects like the original.
   * `locals` carries template loop variables used inside the path (e.g. `rows[$index].amount`; added by S7).
   */
  $set(expr: string, value: any, locals?: Record<string, any>): void {
    const $parse = this.bridge.get<any>('$parse');
    if ($parse) {
      $parse(expr).assign(this, value, locals);
      return;
    }
    const keys = expr.split('.');
    let cur: any = this;
    for (const k of keys.slice(0, -1)) {
      cur = cur[k] ??= {};
    }
    cur[keys[keys.length - 1]] = value;
  }

  $eval(expr: any): any {
    return typeof expr === 'function' ? expr(this) : this.bridge.get<any>('$parse')?.(expr)(this);
  }

  /** Runs watchers until stable (like `$digest`, at most 10 passes). */
  $digest(): void {
    const ng = this.ng();
    for (let pass = 0; pass < 10; pass++) {
      let dirty = false;
      for (const w of [...this.watchers]) {
        let value: any;
        try {
          value = w.get(this);
        } catch {
          value = undefined;
        }
        const changed =
          w.last === UNSET ||
          (w.deep ? !(ng ? ng.equals(value, w.last) : JSON.stringify(value) === JSON.stringify(w.last)) : !Object.is(value, w.last));
        if (changed) {
          dirty = true;
          const old = w.last === UNSET ? value : w.last;
          w.last = w.deep && ng ? ng.copy(value) : value;
          w.listener(value, old, this);
        }
      }
      if (!dirty) {
        return;
      }
    }
  }

  // ----- $uibModal -----
  private openModal(opts: any): any {
    const tpl = this.modalTemplates?.find((t) => t.mifosModalTemplate() === opts.templateUrl);
    let resolveResult!: (v: any) => void;
    let rejectResult!: (v: any) => void;
    const result = new Promise((res, rej) => {
      resolveResult = res;
      rejectResult = rej;
    });
    result.catch(() => undefined);
    const ref = openLegacyModal(this.modals, LegacyModalHostComponent, this.ngInjector, {
      size: opts.size,
      backdrop: opts.backdrop ?? true,
    });
    const scope: any = Object.create(this.bridge.get<any>('$rootScope') ?? {});
    const instance = {
      close: (v?: any) => {
        ref.close(v);
        resolveResult(v);
      },
      dismiss: (v?: any) => {
        ref.dismiss(v);
        rejectResult(v);
      },
      result,
    };
    ref.result.then(
      () => undefined,
      (reason) => rejectResult(reason),
    );
    const ctrl = opts.controller;
    if (ctrl) {
      const fn = Array.isArray(ctrl) ? ctrl[ctrl.length - 1] : ctrl;
      const names: string[] = Array.isArray(ctrl) ? ctrl.slice(0, -1) : (ctrl.$inject ?? ['$scope', '$uibModalInstance']);
      const resolves = opts.resolve ?? {};
      const args = names.map((n) => {
        if (n === '$scope') {
          return scope;
        }
        if (n === '$uibModalInstance') {
          return instance;
        }
        if (n in resolves) {
          const r = resolves[n];
          return typeof r === 'function' ? r() : r;
        }
        return this.resolve(n);
      });
      fn(...args);
    }
    ref.componentInstance.template = tpl?.template ?? null;
    ref.componentInstance.scope = scope;
    return instance;
  }
}

/**
 * `resourceFactory.<name>.<action>(params?, data?, success?, error?)` with `$resource`'s argument rules. Returns the
 * value object (array or object) that is filled when the response arrives, with `$promise`, like `$resource`.
 */
export function resourceShim(rf: LegacyResourceFactory): any {
  const cache: Record<string, any> = {};
  return new Proxy(
    {},
    {
      get: (_t, name: string) => {
        if (!(name in RESOURCES)) {
          return undefined;
        }
        cache[name] ??= wrapResource(rf, name);
        return cache[name];
      },
    },
  );
}

function wrapResource(rf: LegacyResourceFactory, name: string): any {
  const res = rf.resource(name);
  const def = RESOURCES[name];
  const out: any = {};
  for (const action of Object.keys(res)) {
    const meta: { method: string; isArray?: boolean } = def.actions[action] ?? {
      method: action === 'save' ? 'POST' : action === 'remove' || action === 'delete' ? 'DELETE' : 'GET',
      isArray: action === 'query',
    };
    const hasBody = /^(POST|PUT|PATCH)$/i.test(meta.method);
    out[action] = (...args: any[]) => {
      let params: any = {};
      let data: any;
      let success: any;
      let error: any;
      const fns = args.filter((a) => typeof a === 'function');
      const objs = args.filter((a) => typeof a !== 'function');
      [success, error] = fns;
      if (objs.length >= 2) {
        [params, data] = objs;
      } else if (objs.length === 1) {
        // angular-resource 1.8: a lone object is the body for write actions, the params otherwise.
        if (hasBody) {
          data = objs[0];
        } else {
          params = objs[0];
        }
      }
      const value: any = meta.isArray ? [] : {};
      const obs: Observable<any> = res[action](params ?? {}, data);
      value.$promise = new Promise((resolve, reject) => {
        obs.subscribe({
          next: (body) => {
            if (meta.isArray && Array.isArray(body)) {
              value.length = 0;
              value.push(...body);
            } else if (body && typeof body === 'object') {
              Object.assign(value, body);
            }
            value.$resolved = true;
            // angular-resource calls success with the resource object; a null/empty body leaves it as `{}` (S9: GET /reports/0).
            success?.(meta.isArray || body == null || typeof body === 'object' ? value : body, () => undefined);
            resolve(value);
          },
          error: (err) => {
            value.$resolved = true;
            error?.(err?.error !== undefined ? { data: err.error, status: err.status } : err);
            reject(err);
          },
        });
      });
      value.$promise.catch(() => undefined);
      return value;
    };
  }
  return out;
}
