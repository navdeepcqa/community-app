import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AppNav } from './app-nav';
import { LegacyHttp, QuietObservable, apiUrl, encodeUriSegment, serializeQuery, toJsonBody } from './legacy-http';
import { OffsetPager } from './offset-pager';
import { SearchCriteriaStore, injectFilterMemory, sameOption } from './shell-context';

describe('legacy-http (the $resource wire format)', () => {
  it('serialises the query like $httpParamSerializer: sorted keys, null/undefined dropped, AngularJS encoding', () => {
    expect(serializeQuery({ paged: true, offset: 0, limit: 14, makerId: null, entityName: undefined })).toBe('limit=14&offset=0&paged=true');
    expect(serializeQuery({ fields: 'id,firstname,lastname', q: 'a b@c:d' })).toBe('fields=id,firstname,lastname&q=a+b@c:d');
    expect(serializeQuery({ type: {} })).toBe('type=%7B%7D');
  });

  it('builds paths like $resource: empty segments dropped, trailing slash stripped, segments encoded', () => {
    expect(apiUrl(['CreditBureauConfiguration'])).toBe('/fineract-provider/api/v1/CreditBureauConfiguration');
    expect(apiUrl(['datatables', 'dt one', '5', undefined], { genericResultSet: 'true' })).toBe(
      '/fineract-provider/api/v1/datatables/dt%20one/5?genericResultSet=true',
    );
    expect(apiUrl(['entitytoentitymapping', 1, 0, 0])).toBe('/fineract-provider/api/v1/entitytoentitymapping/1/0/0');
    expect(encodeUriSegment('a&b=c+d')).toBe('a&b=c+d');
  });

  it('drops $$ keys from bodies like angular.toJson', () => {
    expect(toJsonBody({ a: 1, $$hashKey: 'object:3', nested: [{ $$hashKey: 'x', b: 2 }] })).toEqual({ a: 1, nested: [{ b: 2 }] });
  });

  it('sends method, URL and body; failures without an error handler are swallowed', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(LegacyHttp);
    const ctrl = TestBed.inject(HttpTestingController);
    http.post(['roles', '3'], { roleId: '3', command: 'disable' }, { command: 'disable' }).subscribe();
    const req = ctrl.expectOne('/fineract-provider/api/v1/roles/3?command=disable');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ roleId: '3', command: 'disable' });
    req.flush({}, { status: 400, statusText: 'Bad Request' });
  });

  it('QuietObservable passes errors to an explicit error handler', () => {
    let seen: unknown = null;
    QuietObservable.from(throwError(() => 'boom')).subscribe({ error: (e) => (seen = e) });
    expect(seen).toBe('boom');
    expect(() => QuietObservable.from(throwError(() => 'boom')).subscribe()).not.toThrow();
  });
});

describe('AppNav', () => {
  it('navigates like $location.path (leading slash added) and reloads through __reload', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const router = TestBed.inject(Router);
    const spy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const nav = TestBed.inject(AppNav);
    nav.go('viewaudit/5');
    expect(spy).toHaveBeenCalledWith('/viewaudit/5');
    nav.reload();
    expect(spy).toHaveBeenCalledWith('/__reload', { skipLocationChange: true });
    await Promise.resolve();
    expect(spy).toHaveBeenLastCalledWith('/');
  });
});

describe('search criteria memory', () => {
  it('stores filter text under the legacy key and initialises missing keys to null', () => {
    localStorage.removeItem('mifosX.searchCriteria');
    TestBed.configureTestingModule({});
    const memory = TestBed.runInInjectionContext(() => injectFilterMemory('codes'));
    expect(memory.read()).toBe('');
    expect(JSON.parse(localStorage.getItem('mifosX.searchCriteria')!)).toEqual({ codes: null });
    memory.write('Gender');
    expect(JSON.parse(localStorage.getItem('mifosX.searchCriteria')!)).toEqual({ codes: 'Gender' });
    expect(TestBed.inject(SearchCriteriaStore).criteria(null)['codes']).toBe('Gender');
  });

  it('uses the shell search memory when there is a shell', () => {
    TestBed.configureTestingModule({});
    const store = TestBed.inject(SearchCriteriaStore);
    const shell = { searchCriteria: { hooks: 'x' }, saveSC: vi.fn() };
    expect(store.criteria(shell)).toBe(shell.searchCriteria);
    store.save(shell);
    expect(shell.saveSC).toHaveBeenCalled();
  });
});

describe('OffsetPager', () => {
  it('pages with offset/limit and knows next/previous like PaginatorService', () => {
    const calls: number[] = [];
    const pager = new OffsetPager((offset, limit) => {
      calls.push(offset);
      return of({ pageItems: offset === 0 ? new Array(limit).fill(1) : [1] });
    }, 2);
    expect(pager.hasNext()).toBe(true);
    expect(pager.hasPrevious()).toBe(false);
    pager.next();
    expect(pager.currentPageItems.length).toBe(1);
    expect(pager.hasNext()).toBe(false);
    pager.previous();
    expect(calls).toEqual([0, 2, 0]);
  });
});

describe('sameOption', () => {
  it('treats undefined/null/empty as the placeholder', () => {
    expect(sameOption(undefined, '')).toBe(true);
    expect(sameOption(null, undefined)).toBe(true);
    expect(sameOption(1, 1)).toBe(true);
    expect(sameOption(1, '1')).toBe(false);
  });
});
