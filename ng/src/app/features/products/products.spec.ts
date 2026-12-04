import { Component, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { describe, expect, it } from 'vitest';
import { lateValidity } from '../../shared/late-validate.directive';
import { EmptyHrefDirective } from '../../shared/empty-href.directive';
import { EntriesPipe, PagePipe } from '../../shared/format/format.pipes';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { WizardComponent } from '../../shared/wizard.component';
import { ChargesApi, chargeCalculationFilter, withoutSecondOption } from './charges/charges.api';
import { CollateralsApi } from './collaterals/collaterals.api';
import { DepositProductsApi } from './common/deposit-products.api';
import { toggleShowOrHide } from './common/product-accounting';
import { seg } from './common/product-http';
import { PRODUCT_UI_IMPORTS } from './common/product-ui';
import { setSummary, setSummaryValue } from './common/product-wizard';
import { FloatingRatesApi } from './floating-rates/floating-rates.api';
import { ChartEditor, setOptionId } from './interest-chart/deposit-chart';
import { LoanProductsApi } from './loan/loan-products.api';
import { ProductMixApi } from './product-mix/product-mix.api';
import { moveProducts, restrictedIds } from './product-mix/product-mix-lists';
import { RatesApi } from './rates/rates.api';
import { S4_DEAD_ROUTES, S4_ROUTES, S4_SCREENS } from './s4-routes';
import { SavingProductsApi } from './saving/saving-products.api';
import { OffsetPaginator, ShareProductsApi } from './share/share-products.api';
import { CreateTaxGroupComponent } from './tax/create-tax-group.component';
import { TaxApi } from './tax/tax.api';
import { apiPath, serializeQuery } from '../../core/api-url';
import { FormatService } from '../../shared/format/format.service';

const API = '/fineract-provider/api/v1';

function setup(): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService()],
  });
  return TestBed.inject(HttpTestingController);
}

describe('products route table (S4 routes, S11 typed inputs)', () => {
  it('covers all 58 appendix A routes; every path parameter is a screen input of the same name', () => {
    expect(S4_ROUTES.length).toBe(57);
    expect(S4_DEAD_ROUTES.map((r) => r.id)).toEqual(['S4-R037']);
    const ids = new Set([...S4_ROUTES, ...S4_DEAD_ROUTES].map((r) => r.id));
    for (let i = 1; i <= 58; i++) {
      expect(ids.has('S4-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S4_ROUTES) {
      expect(S4_SCREENS[r.screen], r.screen).toBeTypeOf('function');
      const params = [...r.path.matchAll(/:(\w+)/g)].map((m) => m[1]);
      for (const p of params) {
        expect(r.inputs?.[p], r.path).toBe(p);
      }
    }
  });
});

describe('product request URLs (same bytes as the legacy $resource calls)', () => {
  it('sorts and encodes query parameters like $httpParamSerializer; missing path parameters drop the segment', () => {
    expect(serializeQuery({ template: 'true', associations: 'chartSlabs', productId: 3, x: null, y: undefined })).toBe('associations=chartSlabs&productId=3&template=true');
    expect(serializeQuery({ q: 'a b@c:d' })).toBe('q=a+b@c:d');
    expect(serializeQuery({ get: { method: 'GET' } })).toBe('get=%7B%22method%22:%22GET%22%7D');
    expect(seg(null) + seg('') + seg(4)).toBe('/4');
    expect(apiPath('/charges' + seg(7), { template: true })).toBe(API + '/charges/7?template=true');
  });

  it('TaxApi: components, groups, templates and writes', () => {
    const http = setup();
    const api = TestBed.inject(TaxApi);
    api.component('5', 'true').subscribe();
    http.expectOne(API + '/taxes/component/5?template=true').flush({});
    api.groupTemplate().subscribe();
    http.expectOne(API + '/taxes/group/template').flush({});
    api.updateGroup('2', { name: 'G' }).subscribe();
    const put = http.expectOne(API + '/taxes/group/2');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'G' });
    http.verify();
  });

  it('RatesApi, FloatingRatesApi and CollateralsApi', () => {
    const http = setup();
    TestBed.inject(RatesApi).create({ name: 'R', locale: 'en' }).subscribe();
    expect(http.expectOne(API + '/rates').request.method).toBe('POST');
    TestBed.inject(FloatingRatesApi).get('3').subscribe();
    http.expectOne(API + '/floatingrates/3').flush({});
    TestBed.inject(CollateralsApi).delete('9').subscribe();
    expect(http.expectOne(API + '/collateral-management/9').request.method).toBe('DELETE');
    TestBed.inject(CollateralsApi).currencies().subscribe();
    http.expectOne(API + '/collateral-management/template').flush([]);
    http.verify();
  });

  it('ChargesApi sends the charge template call with the legacy parameter table', () => {
    const http = setup();
    const api = TestBed.inject(ChargesApi);
    api.template().subscribe();
    http
      .expectOne(
        API +
          '/charges/template?get=%7B%22method%22:%22GET%22,%22params%22:%7B%7D,%22isArray%22:true%7D&getChargeTemplates=%7B%22method%22:%22GET%22,%22params%22:%7B%7D%7D',
      )
      .flush({});
    api.get('4', true).subscribe();
    http.expectOne(API + '/charges/4?template=true').flush({});
    api.delete('4').subscribe();
    const del = http.expectOne(API + '/charges/4');
    expect(del.request.method).toBe('DELETE');
    expect(del.request.body).toBeNull();
    http.verify();
  });

  it('ProductMixApi, LoanProductsApi and SavingProductsApi', () => {
    const http = setup();
    const mix = TestBed.inject(ProductMixApi);
    mix.getAll().subscribe();
    http.expectOne(API + '/loanproducts?associations=productMixes').flush([]);
    mix.template().subscribe();
    http.expectOne(API + '/loanproducts/template?isProductMixTemplate=true').flush({});
    mix.get(2, true).subscribe();
    http.expectOne(API + '/loanproducts/2/productmix?template=true').flush({});
    TestBed.inject(LoanProductsApi).get('1').subscribe();
    http.expectOne(API + '/loanproducts/1?template=true').flush({});
    TestBed.inject(SavingProductsApi).update('6', { name: 'S' }).subscribe();
    expect(http.expectOne(API + '/savingsproducts/6').request.method).toBe('PUT');
    http.verify();
  });

  it('DepositProductsApi: products of both kinds and interest rate charts', () => {
    const http = setup();
    const api = TestBed.inject(DepositProductsApi);
    api.get('recurringdepositproducts', '3', true).subscribe();
    http.expectOne(API + '/recurringdepositproducts/3?template=true').flush({});
    api.chart('5', '3').subscribe();
    http.expectOne(API + '/interestratecharts/5?associations=chartSlabs&productId=3&template=true').flush({});
    api.charts('3').subscribe();
    http.expectOne(API + '/interestratecharts?productId=3').flush([]);
    http.verify();
  });

  it('ShareProductsApi: dividends paged by offset, approve without a body', () => {
    const http = setup();
    const api = TestBed.inject(ShareProductsApi);
    const pager = new OffsetPaginator((offset, limit, done) => api.dividends('1', null, { offset, limit, locale: 'en', dateFormat: 'dd MMMM yyyy' }).subscribe(done), 10);
    http.expectOne(API + '/shareproduct/1/dividend?dateFormat=dd+MMMM+yyyy&limit=10&locale=en&offset=0').flush({ pageItems: [] });
    expect(pager.hasNext()).toBe(false);
    expect(pager.hasPrevious()).toBe(false);
    api.approveDividend('1', '2').subscribe();
    const put = http.expectOne(API + '/shareproduct/1/dividend/2?command=approve');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toBeNull();
    http.verify();
  });
});

describe('product screen logic', () => {
  it('wizard summary: copies the chosen label, creates missing objects, skips unmatched values', () => {
    const summary: Record<string, unknown> = { minDepositTermType: 2 };
    setSummary(summary, 'currency.name', [{ code: 'USD', name: 'US Dollar' }], 'USD', 'code', 'name');
    expect(summary).toEqual({ minDepositTermType: 2, currency: { name: 'US Dollar' } });
    setSummary(summary, 'fund.name', [{ id: 1, name: 'F' }], 9, 'id', 'name');
    expect(summary['fund']).toEqual({});
    setSummary(summary, 'minDepositTermType.value', [{ id: 2, value: 'Days' }], 2);
    expect(summary['minDepositTermType']).toBe(2);
    setSummaryValue(summary, 'a.b', 5);
    expect(summary['a']).toEqual({ b: 5 });
  });

  it('charge helpers: restart frequency options and calculation filter', () => {
    expect(withoutSecondOption([{ id: 0 }, { id: 1 }, { id: 2 }]).map((o) => o.id)).toEqual([0, 2]);
    expect(chargeCalculationFilter(12)({ id: 3 })).toBe(false);
    expect(chargeCalculationFilter(1)({ id: 5 })).toBe(false);
    expect(chargeCalculationFilter(1)({ id: 1 })).toBe(true);
  });

  it('product mix lists move selected products like the legacy for…in walk', () => {
    const allowed = [{ id: 1, name: 'A', includeInBorrowerCycle: true }, { id: 2, name: 'B' }];
    const restricted: { id: number | string; name?: string }[] = [];
    const selected: (number | string)[] = ['2'];
    moveProducts(selected, allowed, restricted, true);
    expect(allowed.map((p) => p.id)).toEqual([1]);
    expect(restricted).toEqual([{ id: '2', name: 'B', includeInBorrowerCycle: undefined }]);
    expect(selected).toEqual([]);
    expect(restrictedIds(restricted)).toEqual(['2']);
  });

  it('interest rate chart editor: slabs continue the last period and requests keep the legacy shape', () => {
    const editor = new ChartEditor(
      { firstPeriodType: () => ({}), idKey: 'none', productId: '3', dropEmptyChartFields: true, editIncentives: false },
      () => '01 December 2026',
      () => 'en',
      () => 'dd MMMM yyyy',
    );
    editor.chart = { name: 'C', chartSlabs: [] };
    editor.addNewRow();
    const first = editor.chart.chartSlabs![0];
    setOptionId(first, 'periodType', 1);
    first.fromPeriod = 1;
    first.toPeriod = '12';
    first.annualInterestRate = 5;
    editor.addNewRow();
    expect(editor.chart.chartSlabs![1]).toEqual({ periodType: { id: 1 }, fromPeriod: 13, amountRangeFrom: '', incentives: [] });
    const body = editor.chartData();
    expect(Object.keys(body)).toEqual(['name', 'fromDate', 'endDate', 'productId', 'dateFormat', 'locale', 'chartSlabs']);
    // '' survives the legacy `!v && v != 0` clean-up ('' == 0).
    expect(body.chartSlabs![0]).toEqual({ fromPeriod: 1, toPeriod: '12', amountRangeFrom: '', annualInterestRate: 5, locale: 'en', incentives: [], periodType: 1 });
    const row: { attributeName: '' | { id?: number } } = { attributeName: '' };
    setOptionId(row, 'attributeName', 2);
    expect(row.attributeName).toEqual({ id: 2 });
  });

  it('show/hide toggle of the advanced accounting rules', () => {
    expect(toggleShowOrHide('show')).toBe('hide');
    expect(toggleShowOrHide('hide')).toBe('show');
  });

  it('create tax group: rows become {taxComponentId, startDate} and the view opens on success', () => {
    const http = setup();
    const fmt = TestBed.inject(FormatService);
    fmt.date = () => '01 December 2026';
    const f = TestBed.createComponent(CreateTaxGroupComponent);
    f.detectChanges();
    http.expectOne(API + '/taxes/group/template').flush({ taxComponents: [{ id: 4, name: 'VAT' }] });
    const c = f.componentInstance;
    c.formData.name = 'G1';
    c.addTaxComponent();
    c.taxComponents[0].taxComponentId = 4;
    c.submit();
    const post = http.expectOne(API + '/taxes/group');
    expect(post.request.body).toEqual({
      name: 'G1',
      locale: 'en',
      taxComponents: [{ taxComponentId: 4, startDate: '01 December 2026' }],
      dateFormat: 'dd MMMM yyyy',
    });
    post.flush({ resourceId: 8 });
    http.verify();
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
    const page = new PagePipe();
    expect(page.transform([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    expect(page.transform(null as never, 1, 2)).toEqual([]);
    expect(new EntriesPipe().transform({ b: 1, a: 2 })).toEqual([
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
  imports: [PRODUCT_UI_IMPORTS],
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
