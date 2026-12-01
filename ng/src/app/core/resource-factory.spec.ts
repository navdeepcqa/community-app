import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LEGACY_RESOURCES } from './legacy-resources';
import { ResourceFactory, buildUrl, encodeUriQuery, serializeParams } from './resource-factory.service';

describe('ResourceFactory ($resource port)', () => {
  let rf: ResourceFactory;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ResourceFactory, provideHttpClient(), provideHttpClientTesting()] });
    rf = TestBed.inject(ResourceFactory);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('has every legacy resource definition', () => {
    expect(Object.keys(LEGACY_RESOURCES).length).toBeGreaterThan(150);
    expect(LEGACY_RESOURCES['codeResources'].url).toBe('/fineract-provider/api/v1/codes/:codeId');
  });

  it('substitutes path params, strips the trailing segment when absent and sends other params as query', () => {
    expect(buildUrl('/api/codes/:codeId', {})).toEqual({ url: '/api/codes', query: {} });
    expect(buildUrl('/api/codes/:codeId', { codeId: 5, x: 1 })).toEqual({ url: '/api/codes/5', query: { x: 1 } });
    expect(buildUrl('/api/codes/:codeId/codevalues/:codevalueId', { codeId: 2 }).url).toBe('/api/codes/2/codevalues');
  });

  it('serialises query params like AngularJS (sorted, arrays repeated, null skipped)', () => {
    expect(serializeParams({ b: 2, a: 'x y', n: null, list: [1, 2] })).toBe('a=x+y&b=2&list=1&list=2');
    expect(encodeUriQuery('a@b:c$d,e;f g', true)).toBe('a@b:c$d,e;f%20g');
  });

  it('GET with params and PUT with @-defaults from the body', () => {
    rf.resource('codeResources')['getAllCodes']().subscribe();
    http.expectOne('/fineract-provider/api/v1/codes').flush([]);

    rf.resource('codeValueResource')['update']({ codeId: 3, codevalueId: 9 }, { name: 'n' }).subscribe();
    const put = http.expectOne('/fineract-provider/api/v1/codes/3/codevalues/9');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'n' });
    put.flush({});

    rf.resource('userListResource')['get']({ userId: 1, template: 'true' }).subscribe();
    http.expectOne('/fineract-provider/api/v1/users/1?template=true').flush({});
  });

  it('a call without an error callback does not raise an unhandled error (like $resource callbacks)', () => {
    let got = false;
    rf.resource('codeResources')['get']({ codeId: 404 }).subscribe(() => (got = true));
    http.expectOne('/fineract-provider/api/v1/codes/404').flush({}, { status: 404, statusText: 'Not Found' });
    expect(got).toBe(false);
  });

  it('delivers errors to an explicit error callback', () => {
    let failed = false;
    rf.resource('codeResources')['get']({ codeId: 1 }).subscribe({ error: () => (failed = true) });
    http.expectOne('/fineract-provider/api/v1/codes/1').flush({}, { status: 500, statusText: 'x' });
    expect(failed).toBe(true);
  });
});
