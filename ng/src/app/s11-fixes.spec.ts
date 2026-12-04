import { HttpParams, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LEGACY_QUERY_CODEC } from './core/api-url';
import { CreditBureauApi } from './features/admin-system/creditbureau/creditbureau.api';
import { timeText, withTime } from './features/organization/misc/sms-campaign-edit.component';
import { legacyParams } from './features/reports/reports-common';
import { SearchApi } from './features/reports/search/search.api';
import { toParams } from './features/clients/s5.api';

const API = '/fineract-provider/api/v1';

describe('S11 fixes: query encoding like AngularJS $http', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));

  it('the codec sends spaces as + and keeps , : @ $ ; but encodes + = / ?', () => {
    const p = new HttpParams({ encoder: LEGACY_QUERY_CODEC }).set('q', 'a b,c:d@e$f;g+h=i/j?k');
    expect(p.toString()).toBe('q=a+b,c:d@e$f;g%2Bh%3Di%2Fj%3Fk');
    expect(legacyParams({ query: 'Standard Individual Client' }).toString()).toBe('query=Standard+Individual+Client');
    expect(toParams({ sqlSearch: "display_name like '%a b%'" }).toString()).toBe('sqlSearch=display_name+like+\'%25a+b%25\'');
  });

  it('global search sends the query form-style (spaces as +), like the original', () => {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(SearchApi).search({ query: 'Standard Individual Client', resource: 'clients,groups', exactMatch: 'false' }).subscribe();
    const req = http.expectOne((r) => r.url === API + '/search');
    expect(req.request.urlWithParams).toBe(API + '/search?exactMatch=false&query=Standard+Individual+Client&resource=clients,groups');
    req.flush([]);
  });

  it('credit bureau configuration update is a PUT on the configuration id', () => {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(CreditBureauApi).updateConfiguration(7, { value: 'v', description: 'd' }).subscribe();
    const req = http.expectOne(API + '/CreditBureauConfiguration/configuration/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ value: 'v', description: 'd' });
    req.flush({});
  });
});

describe('S11 fixes: SMS campaign schedule time', () => {
  it('formats and parses the time of day', () => {
    const t = new Date(0, 0, 0, 9, 5, 7);
    expect(timeText(t)).toBe('09:05:07');
    expect(timeText(undefined)).toBe('');
    const next = withTime(t, '14:30');
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([14, 30, 0]);
    expect(withTime(t, '18:01:02').getSeconds()).toBe(2);
    expect(withTime(t, '')).toBe(t);
  });
});
