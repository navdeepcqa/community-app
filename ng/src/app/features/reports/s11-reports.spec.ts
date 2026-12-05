import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { AdHocQueryApi } from './adhocquery/adhocquery.api';
import { CollectionApi, CollectionSheet, depositTypeCode, loanTotalDue, numberOrZero } from './collection/collection.api';
import { productiveTotals } from './collection/productivecollectionsheet.component';
import { ReportsNavigation, legacyCompare, legacyParams } from './reports-common';
import { ReportsApi } from './reports/reports.api';
import { invalidDate, paramFromRow } from './reports/run-reports.component';
import { uniqueReports } from './reports/view-reports.component';
import { xbrlTableHtml } from './reports/xbrlreport.component';
import { SearchApi } from './search/search.api';
import { SelfServiceApi } from './selfservice/selfservice.api';
import { SurveysApi } from './surveys/surveys.api';
import { surveyRows } from './surveys/viewclientsurvey.component';
import { TemplatesApi } from './templates/templates.api';
import { defaultMapper } from './templates/template-form';

const API = '/fineract-provider/api/v1';

describe('S11 reports API services (same method, URL, params and body as the legacy resources)', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('AdHocQueryApi: list, template, get with template=true, create, update, delete without body', () => {
    const api = TestBed.inject(AdHocQueryApi);
    api.getAll().subscribe();
    http.expectOne({ method: 'GET', url: `${API}/adhocquery` }).flush([]);
    api.template().subscribe();
    http.expectOne({ method: 'GET', url: `${API}/adhocquery/template` }).flush({});
    api.get(4, true).subscribe();
    expect(http.expectOne((r) => r.url === `${API}/adhocquery/4` && r.params.get('template') === 'true').request.method).toBe('GET');
    api.create({ name: 'q' }).subscribe();
    expect(http.expectOne({ method: 'POST', url: `${API}/adhocquery` }).request.body).toEqual({ name: 'q' });
    api.update(4, { isActive: true }).subscribe();
    expect(http.expectOne({ method: 'PUT', url: `${API}/adhocquery/4` }).request.body).toEqual({ isActive: true });
    api.delete(4).subscribe();
    expect(http.expectOne({ method: 'DELETE', url: `${API}/adhocquery/4` }).request.body).toBeNull();
  });

  it('TemplatesApi: /templates/template, /templates/:id/template, /templates/:id', () => {
    const api = TestBed.inject(TemplatesApi);
    api.details().subscribe();
    http.expectOne({ method: 'GET', url: `${API}/templates/template` }).flush({});
    api.details('7').subscribe();
    http.expectOne({ method: 'GET', url: `${API}/templates/7/template` }).flush({});
    api.get(7).subscribe();
    http.expectOne({ method: 'GET', url: `${API}/templates/7` }).flush({});
    api.update(7, { name: 'n' }).subscribe();
    http.expectOne({ method: 'PUT', url: `${API}/templates/7` }).flush({});
  });

  it('SurveysApi: activate/deactivate posts the lone object as body and its command as a query parameter', () => {
    const api = TestBed.inject(SurveysApi);
    api.activateOrDeactivate(3, 'deactivate').subscribe();
    const req = http.expectOne((r) => r.url === `${API}/surveys/3` && r.params.get('command') === 'deactivate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ surveyId: 3, command: 'deactivate' });
    api.clientScorecards('9').subscribe();
    http.expectOne({ method: 'GET', url: `${API}/surveys/scorecards/clients/9` }).flush([]);
  });

  it('SearchApi: /search params, advanced search without the trailing slash, client details with clientInfo=true', () => {
    const api = TestBed.inject(SearchApi);
    api.search({ query: 'a', resource: 'clients', exactMatch: undefined }).subscribe();
    const s = http.expectOne((r) => r.url === `${API}/search`);
    expect(s.request.params.keys()).toEqual(['query', 'resource']);
    api.advancedSearch({ locale: 'en', dateFormat: 'yyyy-MM-dd' }).subscribe();
    http.expectOne({ method: 'POST', url: `${API}/search/advance` }).flush([]);
    api.advancedClientDetails({ locale: 'en', dateFormat: 'yyyy-MM-dd' }).subscribe();
    expect(http.expectOne((r) => r.url === `${API}/search/advance` && r.params.get('clientInfo') === 'true').request.method).toBe('POST');
    api.center(5).subscribe();
    http.expectOne((r) => r.url === `${API}/centers/5` && r.params.get('associations') === 'groupMembers').flush({});
  });

  it('SelfServiceApi: user template, client, POST /users', () => {
    const api = TestBed.inject(SelfServiceApi);
    api.userTemplate().subscribe();
    http.expectOne({ method: 'GET', url: `${API}/users/template` }).flush({});
    api.client('2').subscribe();
    http.expectOne({ method: 'GET', url: `${API}/clients/2` }).flush({});
    api.createUser({ isSelfServiceUser: true, sendPasswordToEmail: true, roles: [2] }).subscribe();
    http.expectOne({ method: 'POST', url: `${API}/users` }).flush({ resourceId: 1 });
  });

  it('ReportsApi: reportSource is the path, the rest the query; mix mapping body is the JSON string', () => {
    const api = TestBed.inject(ReportsApi);
    api.runReport({ reportSource: 'Client Listing', R_officeId: 1, parameterType: true }).subscribe();
    const r = http.expectOne((x) => x.url === `${API}/runreports/Client%20Listing`);
    expect(r.request.params.keys()).toEqual(['R_officeId', 'parameterType']);
    api.reportParameters('29').subscribe();
    http.expectOne((x) => x.url === `${API}/reports/29` && x.params.get('fields') === 'reportParameters').flush(null);
    api.saveMixMapping('{"config":"{}","identifier":"default"}').subscribe();
    expect(http.expectOne({ method: 'PUT', url: `${API}/mixmapping` }).request.body).toBe('{"config":"{}","identifier":"default"}');
    api.mixReport('2026-01-01', '').subscribe();
    const m = http.expectOne(`${API}/mixreport?startDate=2026-01-01&endDate=`);
    expect(m.request.responseType).toBe('text');
  });

  it('CollectionApi: staff always with status=all, centre/group commands, /collectionsheet', () => {
    const api = TestBed.inject(CollectionApi);
    api.loanOfficers(1).subscribe();
    expect(http.expectOne((r) => r.url === `${API}/staff`).request.params.get('status')).toBe('all');
    api.entityCommand('groups', 0, 'generateCollectionSheet', {}).subscribe();
    http.expectOne((r) => r.url === `${API}/groups/0` && r.params.get('command') === 'generateCollectionSheet').flush({});
    api.entityCommand('centers', '', 'saveCollectionSheet', {}).subscribe();
    http.expectOne((r) => r.url === `${API}/centers` && r.params.get('command') === 'saveCollectionSheet').flush({});
    api.collectionSheet('generateCollectionSheet', { officeId: 1 }).subscribe();
    http.expectOne((r) => r.url === `${API}/collectionsheet`).flush({});
  });
});

describe('S11 reports logic', () => {
  it('legacyParams: sorted keys, null/undefined dropped', () => {
    const p = legacyParams({ b: 1, a: 'x', c: null, d: undefined });
    expect(p.keys()).toEqual(['a', 'b']);
    expect(legacyCompare(undefined, null)).toBe(true);
    expect(legacyCompare(1, '1')).toBe(false);
  });

  it('report list: one entry per consecutive report id', () => {
    const rows = [1, 1, 2, 3, 3].map((id) => ({ report_id: id, report_name: 'r' + id }));
    expect(uniqueReports(rows).map((r) => r.report_id)).toEqual([1, 2, 3]);
  });

  it('run report parameters and date validation', () => {
    const p = paramFromRow(['OfficeIdSelectOne', 'officeId', 'Office', 'select', 'number', '0', 'Y', 'N', null]);
    expect(p.inputName).toBe('R_officeId');
    expect(p.parentParameterName).toBeNull();
    expect(invalidDate('2026-02-30')).toBe(true);
    expect(invalidDate('2026-02-28')).toBe(false);
    expect(invalidDate('28 February 2026')).toBe(true);
  });

  it('collection sheet amounts', () => {
    expect(numberOrZero('abc')).toBe(0);
    expect(loanTotalDue({ loanId: 1, productId: 1, totalDue: 10.001, chargesDue: 'x' })).toBe(10.01);
    expect(depositTypeCode('Recurring Deposit')).toBe(300);
    expect(depositTypeCode('Fixed Deposit')).toBe(400);
  });

  it('productive sheet totals per group and centre', () => {
    const data: CollectionSheet = {
      loanProducts: [{ id: 1, name: 'P' }],
      groups: [
        { groupId: 10, clients: [{ clientId: 1, loans: [{ loanId: 5, productId: 1, totalDue: 100, chargesDue: 5.555 }] }] },
        { groupId: 11, clients: [{ clientId: 2, loans: [{ loanId: 6, productId: 1, totalDue: 0 }] }] },
      ],
    };
    const t = productiveTotals(data);
    expect(t.bulkRepaymentTransactions).toEqual([{ loanId: 5, transactionAmount: 100 }]);
    expect(t.groupTotal.map((g) => g.loanProductArrayDup[0].transactionAmount)).toEqual([105.56, 0]);
    expect(t.grandTotal[0].transactionAmount).toBe(105.56);
  });

  it('client survey rows: one per scorecard value', () => {
    expect(surveyRows([{ surveyName: 'S', username: 'u', scorecardValues: [{ value: 1 }, { value: 2 }] }]).map((r) => r.score)).toEqual([1, 2]);
  });

  it('template default mapper for the tenant', () => {
    expect(defaultMapper('loan').mappersvalue).toMatch(/^loans\/\{\{loanId\}\}\?associations=all&tenantIdentifier=/);
    expect(defaultMapper('client').defaultAddIcon).toBe('true');
  });

  it('XBRL table: one editable row per fact with a context', () => {
    const xml = new DOMParser().parseFromString(
      '<x><ctx id="c1"><scenario>Dim</scenario></ctx><Assets contextRef="c1">12</Assets></x>',
      'text/xml',
    );
    const html = xbrlTableHtml(xml);
    expect(html).toContain('<td>Assets</td><td>Dim</td>');
    expect(html).toContain('id="Assets|c1" value="12"');
  });
});

describe('ReportsNavigation: report names with parentheses', () => {
  it('keeps "(Pentaho)" in the address instead of reading it as an auxiliary outlet', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const spy = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    TestBed.inject(ReportsNavigation).go('/run_report/Active Loans - Summary(Pentaho)', { reportId: 5, type: 'Pentaho' });
    expect(spy).toHaveBeenCalledWith('/run_report/Active Loans - Summary%28Pentaho%29?reportId=5&type=Pentaho');
    const parsed = TestBed.inject(Router).parseUrl('/run_report/Active Loans - Summary%28Pentaho%29');
    expect(parsed.root.children['primary'].segments[1].path).toBe('Active Loans - Summary(Pentaho)');
  });
});
