import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addChartRow, chargeRequests, chartRequest, fieldType, handleDatatables, removeEmptyValues } from './account-application';
import { HoldSavingsAccountComponent } from './savings/hold-savings-account.component';
import { AssignsavingsofficerComponent } from './savings/assignsavingsofficer.component';
import { DepositApi, LookupApi, SavingsApi, SharesApi, TransfersApi } from './savings.api';
import { Paginator, bodyDefaults, resourceUrl } from './savings-shared';
import { formValue } from './savings.models';
import { FormatService } from '../../shared/format/format.service';
import { sameValue } from '../../shared/forms';
import { serializeQuery } from '../../core/api-url';

const API = '/fineract-provider/api/v1';

describe('S11 savings: legacy request format', () => {
  it('builds $resource URLs: path params substituted, missing ones dropped, the rest as a sorted AngularJS query', () => {
    expect(resourceUrl('/savingsaccounts/:accountId/:resourceType/:chargeId', { accountId: 5, resourceType: 'charges', chargeId: 9 })).toBe(
      API + '/savingsaccounts/5/charges/9',
    );
    expect(resourceUrl('/savingsaccounts/:accountId/:resourceType/:chargeId', { accountId: 5, command: 'approve' })).toBe(API + '/savingsaccounts/5?command=approve');
    expect(resourceUrl('/savingsaccounts/:accountId/:resourceType/:chargeId', { associations: 'charges, linkedAccount', accountId: 1, template: 'true' })).toBe(
      API + '/savingsaccounts/1?associations=charges,+linkedAccount&template=true',
    );
    expect(resourceUrl('/standinginstructions/template', {})).toBe(API + '/standinginstructions/template');
  });

  it('serialises like $httpParamSerializer (sorted keys, null/undefined skipped, arrays repeated, dates as ISO)', () => {
    const d = new Date(Date.UTC(2024, 0, 2));
    expect(serializeQuery({ b: 2, a: 'x y', n: null, u: undefined, arr: [1, 2], d })).toBe('a=x+y&arr=1&arr=2&b=2&d=2024-01-02T00:00:00.000Z');
  });

  it('reads `@field` parameter defaults from the body unless given explicitly', () => {
    expect(bodyDefaults(['accountId', 'chargeId'], { chargeId: 3, amount: 1 }, { accountId: 5 })).toEqual({ accountId: 5, chargeId: 3 });
    expect(bodyDefaults(['savingsId'], null, { savingsId: 1 })).toEqual({ savingsId: 1 });
  });

  it('compares select values like ngOptions (null and undefined are the empty option)', () => {
    expect(sameValue(null, undefined)).toBe(true);
    expect(sameValue(1, 1)).toBe(true);
    expect(sameValue(1, '1')).toBe(false);
  });

  it('formValue finds the option and returns its attribute (undefined when not found)', () => {
    expect(formValue([{ id: 1, value: 'Daily' }], 1)).toBe('Daily');
    expect(formValue([{ id: 1, name: 'P' }], 1, 'id', 'name')).toBe('P');
    expect(formValue(undefined, 1)).toBeUndefined();
  });
});

describe('S11 savings: PaginatorService port', () => {
  it('loads the first page, then next/previous by page size; hasNext when a page is full', () => {
    const calls: number[] = [];
    const p = new Paginator<number>((offset, limit, done) => {
      calls.push(offset);
      done({ pageItems: offset === 0 ? Array(limit).fill(1) : [2] });
    }, 14);
    expect(calls).toEqual([0]);
    expect(p.currentPageItems.length).toBe(14);
    expect(p.hasNext()).toBe(true);
    expect(p.hasPrevious()).toBe(false);
    p.next();
    expect(calls).toEqual([0, 14]);
    expect(p.hasNext()).toBe(false);
    p.next();
    expect(calls).toEqual([0, 14]);
    p.previous();
    expect(calls).toEqual([0, 14, 0]);
  });
});

describe('S11 savings: API services send the legacy requests', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('SavingsApi: account, commands (chargeId from the body like savingsResource), transactions, block', () => {
    const api = TestBed.inject(SavingsApi);
    api.get({ accountId: 3, associations: 'all' }).subscribe();
    http.expectOne(API + '/savingsaccounts/3?associations=all').flush({});
    api.save({ accountId: 3, command: 'approve' }, { approvedOnDate: 'x', chargeId: 7 }).subscribe();
    const save = http.expectOne(API + '/savingsaccounts/3/7?command=approve');
    expect(save.request.method).toBe('POST');
    expect(save.request.body).toEqual({ approvedOnDate: 'x', chargeId: 7 });
    save.flush({});
    api.saveTransaction({ savingsId: 3, transactionId: 4, command: 'undo' }, { transactionAmount: 0 }).subscribe();
    http.expectOne(API + '/savingsaccounts/3/transactions/4?command=undo').flush({});
    api.block({ savingsId: 3, command: 'unblock' }, null).subscribe();
    const block = http.expectOne(API + '/savingsaccounts/3?command=unblock');
    expect(block.request.body).toBeNull();
    block.flush({});
    api.releaseAmount(3, 9).subscribe();
    http.expectOne(API + '/savingsaccounts/3/transactions/9?command=releaseAmount').flush({});
  });

  it('DepositApi, SharesApi, TransfersApi and LookupApi URLs', () => {
    TestBed.inject(DepositApi).get('fixeddepositaccounts', { accountId: 2, resourceType: 'template', command: 'close' }).subscribe();
    http.expectOne(API + '/fixeddepositaccounts/2/template?command=close').flush({});
    TestBed.inject(SharesApi).put({ shareAccountId: 4 }, { unitPrice: 1 }).subscribe();
    const put = http.expectOne(API + '/accounts/share/4');
    expect(put.request.method).toBe('PUT');
    put.flush({});
    TestBed.inject(TransfersApi).cancelStandingInstruction(8).subscribe();
    const cancel = http.expectOne(API + '/standinginstructions/8?command=delete');
    expect(cancel.request.method).toBe('PUT');
    expect(cancel.request.body).toEqual({});
    cancel.flush({});
    TestBed.inject(TransfersApi).standingInstruction({ standingInstructionId: 8, associations: 'template' }).subscribe();
    http.expectOne(API + '/standinginstructions/8?associations=template').flush({});
    TestBed.inject(LookupApi).gsimAccounts({ groupId: 1, parentGSIMAccountNo: '000' }).subscribe();
    http.expectOne(API + '/groups/1/gsimaccounts?parentGSIMAccountNo=000').flush([]);
    TestBed.inject(LookupApi).codeValues(35).subscribe();
    http.expectOne(API + '/codes/35/codevalues').flush([]);
  });

  it('hold screen: unblocking posts no body, other holds post the form', () => {
    const c = TestBed.runInInjectionContext(() => new HoldSavingsAccountComponent());
    c.ngOnInit();
    c.holdOption = 'savingsAccountUnBlock';
    c.submit();
    const unblock = http.expectOne((r) => r.url.endsWith('/savingsaccounts?command=unblock'));
    expect(unblock.request.body).toBeNull();
    unblock.flush({});
    c.holdChange('debitTransactionFreeze');
    expect(c.showHoldReasons).toBe(true);
    expect(c.showHoldAccount).toBe(false);
    http.expectOne(API + '/codes/36/codevalues').flush([{ id: 1, name: 'r' }]);
    expect(c.reasons).toEqual([{ id: 1, name: 'r' }]);
  });

  it('assign officer: the officer from the template, then locale/format/from officer in the body', () => {
    const c = TestBed.runInInjectionContext(() => new AssignsavingsofficerComponent());
    c.ngOnInit();
    http.expectOne(API + '/savingsaccounts?template=true').flush({ accountNo: '0001', fieldOfficerId: 4, fieldOfficerOptions: [{ id: 6, displayName: 'A' }] });
    expect(c.formData.toSavingsOfficerId).toBe(6);
    c.submit();
    const req = http.expectOne(API + '/savingsaccounts?command=assignSavingsOfficer');
    const fmt = TestBed.inject(FormatService);
    expect(req.request.body).toEqual({ toSavingsOfficerId: 6, locale: fmt.localeCode, dateFormat: fmt.dateFormat, fromSavingsOfficerId: 4 });
    req.flush({});
  });
});

describe('S11 savings: application helpers', () => {
  const fmt = { date: (v: unknown, f?: string) => (v ? 'D(' + String(v) + (f ? ',' + f : '') + ')' : v), dateFormat: 'dd MMMM yyyy', localeCode: 'en' } as unknown as FormatService;

  it('charge requests by charge time (weekly fees only where the legacy form handled them)', () => {
    const charges = [
      { chargeId: 1, amount: 5, chargeTimeType: { value: 'Annual Fee' }, feeOnMonthDay: 'x' },
      { chargeId: 2, amount: 6, chargeTimeType: { value: 'Specified due date' }, dueDate: 'y' },
      { chargeId: 3, amount: 7, chargeTimeType: { value: 'Monthly Fee' }, feeOnMonthDay: 'z', feeInterval: 2 },
      { chargeId: 4, amount: 8, chargeTimeType: { value: 'Weekly Fee', code: 'chargeTimeType.weeklyFee' }, dueDate: 'w', feeInterval: 1 },
    ];
    expect(chargeRequests(fmt, charges, true)).toEqual([
      { chargeId: 1, amount: 5, feeOnMonthDay: 'D(x,dd MMMM)' },
      { chargeId: 2, amount: 6, dueDate: 'D(y)' },
      { chargeId: 3, amount: 7, feeOnMonthDay: 'D(z,dd MMMM)', feeInterval: 2 },
      { chargeId: 4, amount: 8, dueDate: 'D(w)', feeInterval: 1 },
    ]);
    expect(chargeRequests(fmt, charges, false)[3]).toEqual({ chargeId: 4, amount: 8 });
  });

  it('chart request drops empty values (slabs keep zero and empty strings, like the legacy copy)', () => {
    const chart = { id: 1, name: '', chartSlabs: [{ fromPeriod: 0, toPeriod: '', annualInterestRate: 5, periodType: { id: 2 }, incentives: [] }] };
    expect(chartRequest(fmt, chart, undefined, undefined)).toEqual({
      id: 1,
      dateFormat: 'dd MMMM yyyy',
      locale: 'en',
      chartSlabs: [{ fromPeriod: 0, toPeriod: '', annualInterestRate: 5, locale: 'en', incentives: [], periodType: 2 }],
      isActiveChart: 'true',
    });
  });

  it('removeEmptyValues keeps the listed keys; addChartRow continues from the last slab', () => {
    expect(removeEmptyValues({ a: '', b: null, c: 0, d: undefined, linkAccountId: '' }, ['linkAccountId'])).toEqual({ c: 0, linkAccountId: '' });
    const chart = { chartSlabs: [{ toPeriod: 5, amountRangeTo: 100, periodType: { id: 1 } }] };
    addChartRow(chart);
    expect(chart.chartSlabs[1]).toEqual({ periodType: { id: 1 }, fromPeriod: 6, amountRangeFrom: 101 });
  });

  it('datatables: id and entity columns dropped, one request entry and one date holder per table', () => {
    const formData: { datatables?: { data: Record<string, unknown> }[] } = {};
    const formDat = { datatables: [] as { data: Record<string, unknown> }[] };
    const tables = [{ registeredTableName: 't', columnHeaderData: [{ columnName: 'id' }, { columnName: 'savings_account_id' }, { columnName: 'when', columnDisplayType: 'DATETIME' }] }];
    expect(handleDatatables(tables, 'en', formData, formDat)).toBe(2);
    expect(tables[0].columnHeaderData.map((c) => c.columnName)).toEqual(['when']);
    expect(formData.datatables).toEqual([{ registeredTableName: 't', data: { locale: 'en' } }]);
    expect(formDat.datatables).toEqual([{ data: { when: {} } }]);
    expect(fieldType('CODELOOKUP')).toBe('SELECT');
    expect(fieldType('STRING')).toBe('TEXT');
    expect(fieldType(undefined)).toBe('');
  });
});
