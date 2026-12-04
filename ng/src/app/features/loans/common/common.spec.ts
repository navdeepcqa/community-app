import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { LoansApi } from '../loans.api';
import { ResourceHttp } from '../../../core/resource-http';
import { encodeUriQuery, resourceUrl, serializeQuery } from '../../../core/api-url';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

const API = '/fineract-provider/api/v1';

describe('resource-url ($resource URL rules)', () => {
  it('substitutes path parameters and drops missing ones with their slash', () => {
    expect(resourceUrl('/loans/:loanId/:resourceType/:resourceId', { loanId: 5, resourceType: 'charges' })).toBe('/loans/5/charges');
    expect(resourceUrl('/loans/:loanId/:resourceType/:resourceId', {})).toBe('/loans');
  });

  it('puts the other parameters in the query string, keys sorted, null/undefined skipped', () => {
    expect(resourceUrl('/loans/:loanId', { loanId: 1, b: 2, a: 'x y', c: undefined, d: null })).toBe('/loans/1?a=x+y&b=2');
    expect(serializeQuery({ list: [1, 2] })).toBe('list=1&list=2');
  });

  it('reads @field defaults from the request body', () => {
    expect(resourceUrl('/loans/glimAccount/:glimId', { glimId: 3 }, { glimId: '@glimId', command: '@command' }, { command: 'x' })).toBe(
      '/loans/glimAccount/3?command=x',
    );
    expect(resourceUrl('/x', {}, { nationalId: '@nationalId' }, { nationalId: 'A 1' })).toBe('/x?nationalId=A+1');
  });

  it('call parameters win over action defaults', () => {
    expect(resourceUrl('/rescheduleloans/:scheduleId', { scheduleId: 2, command: 'approve' }, { command: 'reschedule' })).toBe(
      '/rescheduleloans/2?command=approve',
    );
  });

  it('encodes like AngularJS encodeUriQuery (keeps @ : $ , ;)', () => {
    expect(encodeUriQuery('a@b:c$d,e;f g')).toBe('a@b:c$d,e;f+g');
  });
});

describe('LoansApi requests', () => {
  let http: HttpTestingController;
  let api: LoansApi;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(LoansApi);
  });
  afterEach(() => http.verify());

  it('loan account details', () => {
    api.loanAccount({ loanId: 7, associations: 'all', exclude: 'guarantors,futureSchedule' }).subscribe();
    http.expectOne(`${API}/loans/7?associations=all&exclude=guarantors,futureSchedule`).flush({});
  });

  it('transaction command with body and no body-derived parameters', () => {
    api.transactionSave({ command: 'repayment', loanId: 4 }, { transactionAmount: 5 }).subscribe();
    const req = http.expectOne(`${API}/loans/4/transactions?command=repayment`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ transactionAmount: 5 });
    req.flush({});
  });

  it('standing instruction cancel is a PUT with command=delete and no body', () => {
    api.standingInstructionCancel({ standingInstructionId: 9 }).subscribe();
    const req = http.expectOne(`${API}/standinginstructions/9?command=delete`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBeNull();
    req.flush({});
  });

  it('delete sends no body', () => {
    api.loanAccountDelete({ loanId: 3, resourceType: 'charges', chargeId: 2 }, { note: 'x' }).subscribe();
    const req = http.expectOne(`${API}/loans/3/charges/2`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toBeNull();
    req.flush({});
  });

  it('client collaterals carry the prodId default', () => {
    api.clientCollaterals({ clientId: 1, prodId: 5 }).subscribe();
    http.expectOne(`${API}/clients/1/collaterals/template?prodId=5`).flush([]);
  });

  it('schedule commands use their command', () => {
    api.scheduleCommand('addVariations', { loanId: 2 }, {}).subscribe();
    http.expectOne(`${API}/loans/2/schedule?command=addVariations`).flush({});
  });

  it('errors without an error callback are swallowed (shown by the API interceptor)', () => {
    const rh = TestBed.inject(ResourceHttp);
    let got = false;
    rh.get({ path: '/x' }).subscribe(() => (got = true));
    http.expectOne(`${API}/x`).flush('no', { status: 500, statusText: 'err' });
    expect(got).toBe(false);
  });
});

describe('NavigationService', () => {
  it('navigates with a URLSearchParams query like $location.search(obj)', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const router = TestBed.inject(Router);
    const spy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    TestBed.inject(NavigationService).navigate('viewtransactions/L1', { productName: 'A B', clientId: 3, groupId: undefined });
    expect(spy).toHaveBeenCalledWith('/viewtransactions/L1?productName=A+B&clientId=3');
  });

  it('keeps the current query string on a plain path change, like $location.path(p)', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const spy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const before = window.location.hash;
    window.location.hash = '#/loanaccount/83/modifytransaction?transactionId=122';
    TestBed.inject(NavigationService).navigate('/viewloanaccount/81');
    window.location.hash = before;
    expect(spy).toHaveBeenCalledWith('/viewloanaccount/81?transactionId=122');
  });

  it('drops a trailing slash before navigating (the route table has none)', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const spy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    TestBed.inject(NavigationService).navigate('/searchtransaction/', { loanId: 83 });
    expect(spy).toHaveBeenCalledWith('/searchtransaction?loanId=83');
  });

  it('sameOption treats undefined, null and empty string as the placeholder', () => {
    expect(sameOption(undefined, '')).toBe(true);
    expect(sameOption(null, undefined)).toBe(true);
    expect(sameOption(1, '1')).toBe(false);
  });
});
