import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, TemplateRef, ViewChild, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, provideRouter } from '@angular/router';
import { notificationRefreshInterceptor, signOutCleanup } from '../app.config';
import { evaluate } from '../features/dashboard/legacy-chart.component';
import { AutofocusDirective } from '../shared/autofocus.directive';
import { DecimalsDirective } from '../shared/decimals.directive';
import { FilterListPipe, OrderByPipe } from '../shared/format/format.pipes';
import { EN_US, setLocaleData } from '../shared/format/locale-data';
import { HasPermissionDirective } from '../shared/has-permission.directive';
import { NumberFormatDirective } from '../shared/number-format.directive';
import { PlainElementsDirective } from '../shared/plain-elements.directive';
import { API_VERSION_PATH } from './api-config';
import { apiPath, resourceUrl, serializeQuery, withQuery } from './api-url';
import { AppEvents } from './app-events.service';
import { BlockUiService } from './block-ui.service';
import { LocalStorageService } from './local-storage.service';
import { NavigationService } from './navigation.service';
import { ResourceHttp } from './resource-http';
import { UiConfigService } from './ui-config.service';

describe('BlockUiService', () => {
  it('is active from a request start until a request finishes (every finish clears it, like the original)', () => {
    const block = TestBed.inject(BlockUiService);
    expect(block.active()).toBe(false);
    block.start();
    block.start();
    expect(block.active()).toBe(true);
    expect(block.stop()).toBe(false);
    expect(block.active()).toBe(false);
    expect(block.stop()).toBe(true);
  });
});

describe('UiConfigService', () => {
  it('reads UIconfig.json once and hands the same copy to every screen; whenEnabled only when it enables itself', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const svc = TestBed.inject(UiConfigService);
    const seen: unknown[] = [];
    svc.load().subscribe((c) => seen.push(c));
    svc.whenEnabled((c) => seen.push(['enabled', c.enableUIDisplayConfiguration]));
    TestBed.inject(HttpTestingController).expectOne('scripts/config/UIconfig.json').flush({ enableUIDisplayConfiguration: true });
    svc.load().subscribe((c) => seen.push(c));
    expect(seen).toEqual([{ enableUIDisplayConfiguration: true }, ['enabled', true], { enableUIDisplayConfiguration: true }]);
    TestBed.inject(HttpTestingController).verify();
  });

  it('a missing file gives null and no enabled callback', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const svc = TestBed.inject(UiConfigService);
    const apply = vi.fn();
    let value: unknown = 'unset';
    svc.load().subscribe((c) => (value = c));
    svc.whenEnabled(apply);
    TestBed.inject(HttpTestingController).expectOne('scripts/config/UIconfig.json').flush('', { status: 404, statusText: 'Not Found' });
    expect(value).toBeNull();
    expect(apply).not.toHaveBeenCalled();
  });
});

describe('NavigationService', () => {
  let spy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    spy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  it('go keeps a query written in the path; goWithQuery serialises like $httpParamSerializer', () => {
    const nav = TestBed.inject(NavigationService);
    nav.go('run_report/X?reportId=1&type=Table');
    expect(spy).toHaveBeenCalledWith('/run_report/X?reportId=1&type=Table');
    nav.goWithQuery('/viewsavingaccount/5', { b: 'x y', a: 1, c: null });
    expect(spy).toHaveBeenLastCalledWith('/viewsavingaccount/5?a=1&b=x+y');
  });

  it('search() and currentPath() read the hash address', () => {
    const nav = TestBed.inject(NavigationService);
    const before = window.location.hash;
    window.location.hash = '#/accounting?glAccountId=3&x=a%20b';
    expect(nav.search()).toEqual({ glAccountId: '3', x: 'a b' });
    window.location.hash = before;
  });

  it('scrollTo scrolls to the element, or to the top when it is missing', () => {
    const nav = TestBed.inject(NavigationService);
    const el = document.createElement('div');
    el.id = 'top-anchor';
    el.scrollIntoView = vi.fn();
    document.body.appendChild(el);
    nav.scrollTo('top-anchor');
    expect(el.scrollIntoView).toHaveBeenCalled();
    el.remove();
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    nav.scrollTo('missing');
    expect(scroll).toHaveBeenCalledWith(0, 0);
  });
});

describe('api-url ($resource rules)', () => {
  it('reads dotted @defaults from the body and keeps query-string placeholders', () => {
    expect(resourceUrl('/loans/:loanId/charges/:chargeId', {}, { loanId: '@loan.id', chargeId: '@chargeId' }, { loan: { id: 7 }, chargeId: 2 })).toBe(
      '/loans/7/charges/2',
    );
    expect(resourceUrl('/runreports/:reportName?R_officeId=:officeId', { reportName: 'A B', officeId: 'x y' })).toBe(
      '/runreports/A%20B?R_officeId=x%20y',
    );
  });

  it('serialises arrays repeated, dates as ISO, objects as JSON; skips null, undefined and functions', () => {
    const d = new Date(Date.UTC(2026, 0, 2));
    expect(serializeQuery({ ids: [1, 2], at: d, o: { a: 1 }, f: () => 1, n: null, u: undefined })).toBe(
      'at=2026-01-02T00:00:00.000Z&ids=1&ids=2&o=%7B%22a%22:1%7D',
    );
    expect(withQuery('/x', {})).toBe('/x');
    expect(apiPath('/loanproducts/3', { template: true })).toBe(API_VERSION_PATH + '/loanproducts/3?template=true');
  });

  it('ResourceHttp: action parameters, the call parameters win; PUT carries the body', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(ResourceHttp);
    http.put({ path: '/loans/:loanId', defaults: { loanId: '@loanId' } }, { command: 'approve' }, { loanId: 4, note: 'n' }, { command: 'x' }).subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne(API_VERSION_PATH + '/loans/4?command=approve');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ loanId: 4, note: 'n' });
    req.flush({});
  });
});

describe('app start-up pieces', () => {
  it('every API response except notifications emits eventFired with the refresh header', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([notificationRefreshInterceptor])), provideHttpClientTesting()] });
    const seen: unknown[] = [];
    TestBed.inject(AppEvents).on('eventFired', (s) => seen.push(s));
    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);
    http.get('/fineract-provider/api/v1/offices').subscribe();
    ctrl.expectOne(() => true).flush([], { headers: { 'X-Notification-Refresh': 'true' } });
    http.get('/fineract-provider/api/v1/notifications').subscribe();
    ctrl.expectOne(() => true).flush([]);
    expect(seen).toEqual(['true']);
  });

  it('sign-out cleanup drops userData and the user two-factor token and invalidates it with the literal "null" token', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const storage = TestBed.inject(LocalStorageService);
    storage.set('userData', { username: 'mifos' });
    storage.set('twofactor', { mifos: { token: 't' }, other: { token: 'o' } });
    signOutCleanup(storage, TestBed.inject(HttpClient));
    expect(storage.get('userData')).toBeNull();
    expect(storage.get('twofactor')).toEqual({ other: { token: 'o' } });
    const req = TestBed.inject(HttpTestingController).expectOne(API_VERSION_PATH + '/twofactor/invalidate');
    expect(req.request.body).toBe('{"token": "null"}');
  });
});

describe('legacy chart expressions', () => {
  it('evaluates paths, calls, literals and width + height', () => {
    const scope = { data: [1], a: { b: 2 }, xFunction() { return this === scope ? 'x' : 'wrong'; }, width: '400', height: '300' };
    expect(evaluate('data', scope)).toEqual([1]);
    expect(evaluate('a.b', scope)).toBe(2);
    expect(evaluate('a.zz.q', scope)).toBeUndefined();
    expect(evaluate('xFunction()', scope)).toBe('x');
    expect(evaluate('width + height', scope)).toBe('400300');
    expect(evaluate('0.5', scope)).toBe(0.5);
    expect(evaluate(undefined, scope)).toBeUndefined();
    expect(evaluate("'txt'", scope)).toBe('txt');
    expect(evaluate('true', scope)).toBe(true);
    expect(evaluate('row.id', scope, { row: { id: 9 } })).toBe(9);
  });
});

describe('format pipes memo', () => {
  it('returns the same array until the input or one of its rows changes', () => {
    const pipe = new FilterListPipe();
    const rows = [{ n: 'a', active: true }, { n: 'b', active: false }];
    const first = pipe.transform(rows, { active: true });
    expect(pipe.transform(rows, { active: true })).toBe(first);
    rows[1].active = true;
    expect(pipe.transform(rows, { active: true }).length).toBe(2);
    const order = new OrderByPipe();
    expect(order.transform(rows, 'n', true).map((r: { n: string }) => r.n)).toEqual(['b', 'a']);
  });
});

@Component({
  standalone: true,
  imports: [FormsModule, HasPermissionDirective, NumberFormatDirective, DecimalsDirective, AutofocusDirective, PlainElementsDirective],
  template: `
    <button id="b1" [mifosHasPermission]="'CREATE_OFFICE'">x</button>
    <input id="num" mifosNumberFormat [(ngModel)]="amount" />
    <input id="dec" mifosDecimals [(ngModel)]="rate" />
    <input id="af" [mifosAutofocus]="focus()" />
    <center id="c">c</center>
  `,
})
class HostComponent {
  amount: string | undefined = '12345.5';
  rate: number | undefined;
  readonly focus = signal(false);
}

describe('shared directives', () => {
  afterEach(() => setLocaleData(null));

  it('has-permission re-evaluates on permissionsChanged; number-format, decimals, autofocus, plain elements', async () => {
    localStorage.setItem('mifosX.userPermissions', JSON.stringify([]));
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect((el.querySelector('#b1') as HTMLElement).style.display).toBe('none');
    localStorage.setItem('mifosX.userPermissions', JSON.stringify(['CREATE_OFFICE']));
    TestBed.inject(AppEvents).emit('permissionsChanged');
    expect((el.querySelector('#b1') as HTMLElement).style.display).toBe('');

    expect((el.querySelector('#num') as HTMLInputElement).value).toBe('12,345.5');
    const dec = el.querySelector('#dec') as HTMLInputElement;
    dec.value = '2.50';
    dec.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.rate).toBe(2.5);
    dec.value = 'x';
    dec.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.rate).toBeUndefined();

    vi.useFakeTimers();
    fixture.componentInstance.focus.set(true);
    fixture.detectChanges();
    vi.runAllTimers();
    vi.useRealTimers();
    expect(document.activeElement?.id).toBe('af');
    expect(el.querySelector('center#c')?.textContent).toBe('c');
  });

  it('number-format follows the locale separators', () => {
    setLocaleData({ ...EN_US, NUMBER_FORMATS: { ...EN_US.NUMBER_FORMATS, DECIMAL_SEP: ',', GROUP_SEP: '.' } });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.amount = '1234,5';
    fixture.detectChanges();
    return fixture.whenStable().then(() => {
      expect((fixture.nativeElement.querySelector('#num') as HTMLInputElement).value).toBe('1.234,5');
    });
  });
});

describe('LocaleService start-up', () => {
  it('loads the stored language locale data and translations before the first screen', async () => {
    const { provideTranslateService, TranslateService } = await import('@ngx-translate/core');
    const { LocaleService } = await import('./locale.service');
    const { currentLocaleData } = await import('../shared/format/locale-data');
    localStorage.setItem('mifosX.Language', JSON.stringify({ name: 'Français', code: 'fr' }));
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ...EN_US, NUMBER_FORMATS: { ...EN_US.NUMBER_FORMATS, DECIMAL_SEP: ',' } }), { status: 200 }),
    );
    TestBed.configureTestingModule({ providers: [provideTranslateService({ fallbackLang: 'en' })] });
    await TestBed.inject(LocaleService).init();
    expect(fetchSpy).toHaveBeenCalledWith('angular/i18n/locale_fr.json');
    expect(currentLocaleData().NUMBER_FORMATS.DECIMAL_SEP).toBe(',');
    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('fr');
    fetchSpy.mockRestore();
    setLocaleData(null);
    localStorage.removeItem('mifosX.Language');
  });

  it('a fresh browser stores the default date format and starts in English', async () => {
    const { provideTranslateService } = await import('@ngx-translate/core');
    const { LocaleService } = await import('./locale.service');
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideTranslateService({ fallbackLang: 'en' })] });
    const locale = TestBed.inject(LocaleService);
    expect(localStorage.getItem('mifosX.dateformat')).toBe('dd MMMM yyyy');
    expect(locale.dft).toBe('dd MMMM yyyy HH:mm:ss');
    expect(locale.languageCode()).toBe('en');
  });
});

describe('TemplateDialogService', () => {
  it('opens a screen template in the Bootstrap 3 dialog with its context, and closes it', async () => {
    const { TemplateDialogService } = await import('../shared/template-dialog.service');
    @Component({ standalone: true, template: `<ng-template #t let-m="m"><p id="dlg">{{ m }}</p></ng-template>` })
    class DialogHostComponent {
      @ViewChild('t', { static: true }) t!: TemplateRef<{ m: string }>;
    }
    const fixture = TestBed.createComponent(DialogHostComponent);
    fixture.detectChanges();
    const ref = TestBed.inject(TemplateDialogService).open(fixture.componentInstance.t, { m: 'hello' });
    TestBed.tick();
    expect(document.querySelector('ngb-modal-window.in #dlg')?.textContent).toBe('hello');
    ref.close('done');
    await expect(ref.result).resolves.toBe('done');
  });
});

describe('format functions used in code', () => {
  it('currency, limitTo and lowercase/uppercase keep the original edge cases', async () => {
    const { formatCurrency } = await import('../shared/format/number-format');
    const { limitTo, lowercase, uppercase, orderByList } = await import('../shared/format/collections');
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatCurrency(-3, '')).toBe('-3.00');
    expect(formatCurrency(null)).toBeNull();
    expect(limitTo([1, 2, 3, 4], -2)).toEqual([3, 4]);
    expect(limitTo('abcdef', 2, 1)).toBe('bc');
    expect(limitTo(12345, 3)).toBe('123');
    expect(lowercase(5)).toBe(5);
    expect(uppercase('ab')).toBe('AB');
    expect(orderByList([{ v: null }, { v: 'b' }, { v: undefined }, { v: 'A' }], 'v')!.map((r) => r.v)).toEqual(['A', 'b', null, undefined]);
  });

  it('date: named formats, quoted literals, ISO strings and invalid input', async () => {
    const { formatDate } = await import('../shared/format/date-format');
    const d = new Date(2026, 2, 4, 15, 6, 7);
    expect(formatDate(d, 'mediumDate')).toBe('Mar 4, 2026');
    expect(formatDate(d, "dd 'of' MMMM")).toBe('04 of March');
    expect(formatDate(d, 'h:mm a')).toBe('3:06 PM');
    expect(formatDate('2026-03-04', 'dd/MM/yyyy')).toBe('04/03/2026');
    expect(formatDate('not a date', 'dd')).toBe('not a date');
    expect(formatDate(null, 'dd')).toBeNull();
  });
});
