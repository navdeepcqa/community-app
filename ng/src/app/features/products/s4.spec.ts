import { describe, expect, it } from 'vitest';
import { LEGACY_RESOURCES as RESOURCES, LegacyResourceFactory, buildUrl, encodeUriQuery, serializeParams, toJsonValue } from '../../shared/legacy-resource';
import { lateValidity } from '../../shared/late-validate.directive';
import { S4_DEAD_ROUTES, S4_ROUTES, S4_SCREENS } from './s4-routes';
import { NgjsEntriesPipe, NgjsPagePipe } from '../../shared/ngjs-pipes';
import { PRODUCT_IMPORTS } from './product-imports';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyHrefDirective } from '../../shared/empty-href.directive';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { WizardComponent } from '../../shared/wizard.component';

describe('S4 route table', () => {
  it('covers all 58 appendix A routes: 57 migrated, 1 dead legacy link kept as-is; each screen registered', () => {
    expect(S4_ROUTES.length).toBe(57);
    expect(S4_DEAD_ROUTES.map((r) => r.id)).toEqual(['S4-R037']);
    expect(new Set(S4_ROUTES.map((r) => r.path)).size).toBe(57);
    const ids = new Set([...S4_ROUTES, ...S4_DEAD_ROUTES].map((r) => r.id));
    for (let i = 1; i <= 58; i++) {
      expect(ids.has('S4-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S4_ROUTES) {
      expect(S4_SCREENS[r.screen], r.screen).toBeTypeOf('function');
      expect(r.inputs).toEqual({ routeParams: '*' });
    }
  });
});

const rf = Object.create(LegacyResourceFactory.prototype) as LegacyResourceFactory;
const legacyRequest = (def: (typeof RESOURCES)[string], action: string, params: Record<string, unknown> = {}, data?: unknown) => {
  const DEF: Record<string, { method: string; isArray?: boolean }> = { get: { method: 'GET' }, save: { method: 'POST' }, query: { method: 'GET', isArray: true }, remove: { method: 'DELETE' }, delete: { method: 'DELETE' } };
  const r = rf.request(def, def.actions[action] ?? DEF[action], params, data);
  return { method: r.method, url: r.url, body: r.body === undefined ? null : JSON.stringify(r.body) };
};

describe('legacy $resource port (shared core ResourceFactory)', () => {
  it('fills path params from params, then @data defaults, and drops missing segments', () => {
    const def = RESOURCES['loanProductResource'];
    expect(legacyRequest(def, 'get', { loanProductId: 1, template: true }).url).toBe(
      '/fineract-provider/api/v1/loanproducts/1?template=true',
    );
    expect(legacyRequest(def, 'get', { resourceType: 'template' }).url).toBe('/fineract-provider/api/v1/loanproducts/template');
    expect(legacyRequest(def, 'getAllLoanProducts').url).toBe('/fineract-provider/api/v1/loanproducts');
  });

  it('reads @field defaults from the data argument, also for GET', () => {
    const def = RESOURCES['shareproductdividendresource'];
    const r = legacyRequest(def, 'getAll', { offset: 0, limit: 10 }, { productId: 7 });
    expect(r.url.startsWith('/fineract-provider/api/v1/shareproduct/7/dividend')).toBe(true);
    expect(r.url).toContain('limit=10&offset=0');
    expect(r.body).toBeNull();
  });

  it('sends write bodies like angular.toJson and no body on DELETE', () => {
    const def = RESOURCES['chargeResource'];
    const save = legacyRequest(def, 'save', {}, { name: 'X', $$hashKey: 'x', amount: 1 });
    expect(save.method).toBe('POST');
    expect(save.body).toBe('{"name":"X","amount":1}');
    const del = legacyRequest(def, 'delete', { chargeId: 3 });
    expect(del).toEqual({ method: 'DELETE', url: '/fineract-provider/api/v1/charges/3', body: null });
  });

  it('serialises query parameters like $httpParamSerializer (sorted, encoded, null dropped, arrays repeated)', () => {
    expect(serializeParams({ b: 'a b', a: 1, c: null, d: undefined, e: [1, 2], f: { k: 1 } })).toBe(
      'a=1&b=a+b&e=1&e=2&f=%7B%22k%22:1%7D',
    );
    expect(encodeUriQuery('a@b:c$d,e;f g', true)).toBe('a@b:c$d,e;f%20g');
    expect(toJsonValue({ a: 1, $$hashKey: 2, $b: 3 })).toEqual({ a: 1, $b: 3 });
  });

  it('strips trailing slashes and keeps :param in query values', () => {
    expect(buildUrl('/x/:id/:sub', { id: 'a b' }).url).toBe('/x/a%20b');
    expect(buildUrl('/x/:id', {}).url).toBe('/x');
    expect(buildUrl('/x/:id', { id: 1, q: 2 }).query).toEqual({ q: 2 });
  });
});

describe('S4 template helpers', () => {
  it('late-validate: numbers with thousands commas, decimals only when asked', () => {
    expect(lateValidity('1,000', true, false)).toBe(true);
    expect(lateValidity('1.5', true, false)).toBe(false);
    expect(lateValidity('1,000.5', false, true)).toBe(true);
    expect(lateValidity('abc', false, true)).toBe(false);
    expect(lateValidity('', true, false)).toBe(true);
    expect(lateValidity('abc', false, false)).toBe(true);
  });

  it('dir-paginate page slice and ng-repeat object entries keep legacy order', () => {
    const page = new NgjsPagePipe();
    expect(page.transform([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    expect(page.transform(null as never, 1, 2)).toEqual([]);
    expect(new NgjsEntriesPipe().transform({ b: 1, a: 2 })).toEqual([
      { key: 'b', value: 1 },
      { key: 'a', value: 2 },
    ]);
  });
});

@Component({
  standalone: true,
  imports: [EmptyHrefDirective],
  template: '<a id="e" href="">x</a><a id="r" href="#/charges">y</a>',
})
class HrefHostComponent {}

describe('S4 shared base fixes (S7/S8 backports)', () => {
  it('<a href=""> does not navigate (AngularJS a directive); real hrefs are untouched', () => {
    const f = TestBed.createComponent(HrefHostComponent);
    f.detectChanges();
    const click = (id: string) => {
      const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
      (f.nativeElement.querySelector('#' + id) as HTMLElement).dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    expect(click('e')).toBe(true);
    expect(click('r')).toBe(false);
  });

  it('wizard removeSteps splices the step list like angular-wizard', () => {
    const w = TestBed.runInInjectionContext(() => new WizardComponent());
    const step = (t: string) => ({ wzTitle: () => t, wzDisabled: () => false, selected: false, completed: false, danger: false }) as never;
    w.addStep(step('a'));
    w.addStep(step('b'));
    w.addStep(step('c'));
    w.removeSteps(1, 2);
    expect(w.enabledSteps().map((s) => s.wzTitle())).toEqual(['a']);
  });
});

@Component({
  standalone: true,
  imports: [ShowHideDirective],
  template: '<div id="x" [mifosShowHide]="[show(), hide()]"></div>',
})
class ShowHideHostComponent {
  readonly show = signal(false);
  readonly hide = signal(false);
}

describe('ng-show + ng-hide on one element (S9 backport)', () => {
  it('start-up add+remove cancel; afterwards the last changed value wins', () => {
    const f = TestBed.createComponent(ShowHideHostComponent);
    const el = () => (f.nativeElement.querySelector('#x') as HTMLElement).classList.contains('ng-hide');
    f.detectChanges();
    TestBed.tick();
    expect(el()).toBe(false); // show=false adds, hide=false removes: cancelled
    f.componentInstance.show.set(true);
    f.detectChanges();
    TestBed.tick();
    expect(el()).toBe(false);
    f.componentInstance.hide.set(true);
    f.detectChanges();
    TestBed.tick();
    expect(el()).toBe(true);
  });
});

@Component({
  standalone: true,
  imports: [PRODUCT_IMPORTS],
  template: `<select id="sel" mifosNgOptions [ngModel]="model" (ngModelChange)="model = $event" [ngModelOptions]="{ standalone: true }">
    <option *ngFor="let o of opts" [ngValue]="o.id">{{ o.name }}</option>
  </select>`,
})
class ProductSelectHostComponent {
  model: unknown = undefined;
  opts = [
    { id: 1, name: 'A' },
    { id: 2, name: 'B' },
  ];
}

describe('S4 selects use AngularJS option values (shared LEGACY_SELECT)', () => {
  it('renders `?` for the unknown option and `number:<id>` for ngOptions values, model stays typed', async () => {
    const f = TestBed.createComponent(ProductSelectHostComponent);
    f.detectChanges();
    await Promise.resolve();
    const sel = f.nativeElement.querySelector('#sel') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.value)).toEqual(['?', 'number:1', 'number:2']);
    sel.value = 'number:2';
    sel.dispatchEvent(new Event('change'));
    expect(f.componentInstance.model).toBe(2);
    f.detectChanges();
    await Promise.resolve();
    expect([...sel.options].map((o) => o.value)).toEqual(['number:1', 'number:2']); // unknown option removed once matched
  });
});
