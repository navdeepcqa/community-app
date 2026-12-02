import { Component, ElementRef, OnDestroy, OnInit, effect, inject, input } from '@angular/core';
import { ngEquals, ngCopy, ngFilter, ngParse } from '../../shared/ng-core-lite';
import { NVD3_DIRECTIVES } from './nvd3-directives';

/**
 * Renders an nvd3 chart from the legacy directive markup (`<nvd3-pie-chart data="data" …><svg height="300"></svg>`).
 *
 * S10: no AngularJS. The angularjs-nvd3-directives code runs natively: the markup's attributes are normalised and
 * bound to an isolate scope exactly like AngularJS does (`@` text, `=` value, `&` expression), then the directive's own
 * controller and link functions draw with the global d3/nv libraries. The SVG is therefore the baseline's.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** AngularJS attribute normalisation (`data-show-legend` → `showLegend`). */
export function normalizeAttr(name: string): string {
  return name.replace(/^(x[:\-_]|data[:\-_])/i, '').replace(/[:\-_]+(.)/g, (_m, c: string) => c.toUpperCase());
}

interface Watch {
  get: () => Any;
  fn: (n: Any, o: Any) => void;
  eq: boolean;
  last: Any;
  init: boolean;
}

@Component({ selector: 'mifos-legacy-chart', standalone: true, template: '' })
export class LegacyChartComponent implements OnInit, OnDestroy {
  /** The directive markup with attributes, e.g. `<nvd3-pie-chart data="data" …><svg height="300"></svg></nvd3-pie-chart>`. */
  readonly markup = input.required<string>();
  /** Values the markup's expressions read (data, x/y/color functions). */
  readonly scopeValues = input<Record<string, unknown>>({});

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private scope: Any = null;
  private watchers: Watch[] = [];
  private bindings: (() => void)[] = [];

  constructor() {
    effect(() => {
      this.scopeValues();
      if (this.scope) {
        this.bindings.forEach((b) => b());
        this.digest();
      }
    });
  }

  ngOnInit(): void {
    const tpl = document.createElement('template');
    tpl.innerHTML = this.markup().trim();
    const element = tpl.content.firstElementChild as HTMLElement | null;
    if (!element) {
      return;
    }
    this.host.nativeElement.appendChild(element);
    if (typeof (window as Any).nv === 'undefined' || typeof (window as Any).d3 === 'undefined') {
      // d3/nvd3 come from the global scripts bundle; without them the markup stays as an empty chart.
      return;
    }
    const name = normalizeAttr(element.tagName.toLowerCase());
    const spec = NVD3_DIRECTIVES[name];
    if (!spec) {
      console.error('[mifos-ng] unknown chart directive', name);
      return;
    }
    const factory = Array.isArray(spec) ? spec[spec.length - 1] : spec;
    const deps = (Array.isArray(spec) ? spec.slice(0, -1) : []).map((d: string) => (d === '$filter' ? ngFilter : null));
    const def = factory(...deps);

    const attrs: Record<string, string> = {};
    for (const a of Array.from(element.attributes)) {
      attrs[normalizeAttr(a.name)] = a.value;
    }
    const values = () => this.scopeValues() as Any;
    const scope: Any = {
      $watch: (expr: Any, fn: (n: Any, o: Any) => void, eq = false) => {
        const get = typeof expr === 'function' ? () => expr(scope) : () => ngParse(expr)(scope);
        this.watchers.push({ get, fn, eq: !!eq, last: undefined, init: true });
      },
      $on: () => () => undefined,
      $eval: (expr: Any, locals?: Any) => (typeof expr === 'function' ? expr(scope, locals) : ngParse(expr)(scope, locals)),
      $evalAsync: (fn: Any) => queueMicrotask(() => (typeof fn === 'function' ? fn(scope) : undefined)),
      $apply: (fn?: Any) => (typeof fn === 'function' ? fn() : undefined),
    };
    for (const [key, mode] of Object.entries<string>(def.scope ?? {})) {
      const attr = mode.slice(1) || key;
      const kind = mode[0];
      if (!(attr in attrs)) {
        if (kind === '&') scope[key] = () => undefined;
        continue;
      }
      if (kind === '@') {
        scope[key] = attrs[attr];
      } else if (kind === '=') {
        const bind = () => (scope[key] = ngParse(attrs[attr])(values()));
        bind();
        this.bindings.push(bind);
      } else if (kind === '&') {
        scope[key] = (locals?: Any) => ngParse(attrs[attr])(values(), locals);
      }
    }
    this.scope = scope;
    const ctrl = def.controller;
    if (ctrl) {
      const fn = Array.isArray(ctrl) ? ctrl[ctrl.length - 1] : ctrl;
      fn(scope, [element], attrs);
    }
    def.link?.(scope, [element], attrs);
    this.digest();
  }

  /** AngularJS-style digest of the directive's watchers (listener first call with new === old). */
  private digest(): void {
    for (let pass = 0; pass < 10; pass++) {
      let dirty = false;
      for (const w of this.watchers) {
        let value: Any;
        try {
          value = w.get();
        } catch {
          value = undefined;
        }
        const changed = w.init || (w.eq ? !ngEquals(value, w.last) : !Object.is(value, w.last));
        if (changed) {
          dirty = true;
          const old = w.init ? value : w.last;
          w.init = false;
          w.last = w.eq ? ngCopy(value) : value;
          w.fn(value, old);
        }
      }
      if (!dirty) {
        return;
      }
    }
  }

  ngOnDestroy(): void {
    this.watchers = [];
    this.bindings = [];
    this.scope = null;
  }
}
