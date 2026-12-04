import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { AccountNumberApi } from './acctnum/acctnum.api';
import { AddressApi } from './address/address.api';
import { AuditApi } from './audit/audit.api';
import { CodesApi } from './codes/codes.api';
import { CreditBureauApi } from './creditbureau/creditbureau.api';
import { DatatablesApi } from './datatables/datatables.api';
import { ExternalServicesApi } from './external/external.api';
import { GlobalConfigApi } from './global/global.api';
import { HooksApi } from './hooks/hooks.api';
import { JobsApi } from './jobs/jobs.api';
import { MakerCheckerApi } from './makerchecker/makerchecker.api';
import { MappingApi } from './mapping/mapping.api';
import { ReportsApi } from './reports/reports.api';
import { RolesApi } from './roles/roles.api';
import { TwoFactorApi } from './twofactor/twofactor.api';
import { UsersApi } from './users/users.api';

const API = '/fineract-provider/api/v1';

/**
 * Each API call must send exactly the request the original `$resource` call sent (method, path, query string in
 * `$httpParamSerializer` order, body), so the expectations below are the baseline requests.
 */
function check(call: () => Observable<unknown>, method: string, url: string, body?: unknown): void {
  const http = TestBed.inject(HttpTestingController);
  call().subscribe();
  const req = http.expectOne((r) => r.urlWithParams === API + url);
  expect(req.request.method).toBe(method);
  if (body !== undefined) {
    expect(req.request.body).toEqual(body);
  }
  req.flush({});
}

describe('Admin & System API services send the legacy requests', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('UsersApi', () => {
    const api = TestBed.inject(UsersApi);
    check(() => api.list('id,firstname,lastname,username,officeName'), 'GET', '/users?fields=id,firstname,lastname,username,officeName');
    check(() => api.list(), 'GET', '/users');
    check(() => api.get('4', true), 'GET', '/users/4?template=true');
    check(() => api.template(), 'GET', '/users/template');
    check(() => api.update('4', { roles: [1] }), 'PUT', '/users/4', { roles: [1] });
    check(() => api.delete('4'), 'DELETE', '/users/4');
    check(() => api.staffOfOffice(2), 'GET', '/staff?officeId=2&status=all');
  });

  it('RolesApi', () => {
    const api = TestBed.inject(RolesApi);
    check(() => api.list(), 'GET', '/roles');
    check(() => api.command('3', 'enable'), 'POST', '/roles/3?command=enable', { roleId: '3', command: 'enable' });
    check(() => api.delete('3'), 'DELETE', '/roles/3');
    check(() => api.updatePermissions('3', { READ_LOAN: true }), 'PUT', '/roles/3/permissions', { permissions: { READ_LOAN: true } });
  });

  it('CodesApi', () => {
    const api = TestBed.inject(CodesApi);
    check(() => api.list(), 'GET', '/codes');
    check(() => api.values('7'), 'GET', '/codes/7/codevalues');
    check(() => api.createValue('7', { name: 'x', isActive: true }), 'POST', '/codes/7/codevalues', { name: 'x', isActive: true });
    check(() => api.deleteValue('7', 9), 'DELETE', '/codes/7/codevalues/9');
  });

  it('DatatablesApi', () => {
    const api = TestBed.inject(DatatablesApi);
    check(() => api.list(), 'GET', '/datatables');
    check(() => api.entries({ datatablename: 'dt', entityId: '5' }), 'GET', '/datatables/dt/5?genericResultSet=true');
    check(() => api.updateEntry({ datatablename: 'dt', entityId: '5', resourceId: '2' }, { a: 1 }), 'PUT', '/datatables/dt/5/2?genericResultSet=true');
    check(() => api.deleteEntry({ datatablename: 'dt', entityId: '5' }), 'DELETE', '/datatables/dt/5?genericResultSet=true');
  });

  it('JobsApi', () => {
    const api = TestBed.inject(JobsApi);
    check(() => api.run(4), 'POST', '/jobs/4?command=executeJob', {});
    check(() => api.history('4', 14, 14), 'GET', '/jobs/4/runhistory?limit=14&offset=14');
    check(() => api.schedulerCommand('stop'), 'POST', '/scheduler?command=stop', {});
  });

  it('HooksApi', () => {
    const api = TestBed.inject(HooksApi);
    check(() => api.get('2', true), 'GET', '/hooks/2?template=true');
    check(() => api.documentTemplates(), 'GET', '/templates');
    check(() => api.documentTemplateEntities(), 'GET', '/templates/template');
  });

  it('MappingApi', () => {
    const api = TestBed.inject(MappingApi);
    check(() => api.mappings(2, 0, 0), 'GET', '/entitytoentitymapping/2/0/0');
    check(() => api.create(2, { fromId: 1 }), 'POST', '/entitytoentitymapping/2', { fromId: 1 });
    check(() => api.savingsProducts(), 'GET', '/savingsaccounts/template');
  });

  it('ReportsApi', () => {
    const api = TestBed.inject(ReportsApi);
    check(() => api.template(), 'GET', '/reports/template');
    check(() => api.get('12', true), 'GET', '/reports/12?template=true');
  });

  it('AccountNumberApi', () => {
    const api = TestBed.inject(AccountNumberApi);
    check(() => api.get('1', true), 'GET', '/accountnumberformats/1?template=true');
    check(() => api.lengthConfiguration(), 'GET', '/configurations/40');
  });

  it('GlobalConfigApi', () => {
    const api = TestBed.inject(GlobalConfigApi);
    check(() => api.setEnabled(5, false), 'PUT', '/configurations/5', { enabled: 'false' });
    check(() => api.updateValue('5', { value: 3 }), 'PUT', '/configurations/5?resourceType=configurations', { value: 3 });
    check(() => api.setCache(2), 'PUT', '/caches', { cacheType: 2 });
  });

  it('AuditApi', () => {
    const api = TestBed.inject(AuditApi);
    check(() => api.searchTemplate(), 'GET', '/audits/searchtemplate');
    check(() => api.search({ offset: 0, limit: 14, paged: true, makerId: 1 }), 'GET', '/audits?limit=14&makerId=1&offset=0&paged=true');
    check(() => api.checkerAction('8', 'approve'), 'POST', '/makercheckers/8?command=approve', {});
  });

  it('MakerCheckerApi', () => {
    const api = TestBed.inject(MakerCheckerApi);
    check(() => api.permissions(), 'GET', '/permissions?makerCheckerable=true');
    check(() => api.update({ CREATE_LOAN: true }), 'PUT', '/permissions?makerCheckerable=true', { permissions: { CREATE_LOAN: true } });
  });

  it('ExternalServicesApi and TwoFactorApi', () => {
    const ext = TestBed.inject(ExternalServicesApi);
    check(() => ext.get('SMTP'), 'GET', '/externalservice/SMTP');
    const tfa = TestBed.inject(TwoFactorApi);
    check(() => tfa.update({ 'otp-token-length': '5' }), 'PUT', '/twofactor/configure', { 'otp-token-length': '5' });
  });

  it('AddressApi', () => {
    const api = TestBed.inject(AddressApi);
    check(() => api.fieldConfiguration(), 'GET', '/fieldconfiguration/ADDRESS');
    check(() => api.list('3', 15, true), 'GET', '/client/3/addresses?status=true&type=15');
    check(() => api.create('3', {}, { street: 's' }), 'POST', '/client/3/addresses?type=%7B%7D', { street: 's' });
  });

  it('CreditBureauApi', () => {
    const api = TestBed.inject(CreditBureauApi);
    check(() => api.bureaus(), 'GET', '/CreditBureauConfiguration');
    check(() => api.addMapping(2, { locale: 'en' }), 'POST', '/CreditBureauConfiguration/mappings/2', { locale: 'en' });
    check(() => api.setMappingActive(4, false), 'PUT', '/CreditBureauConfiguration/mappings', { creditbureauLoanProductMappingId: 4, isActive: false });
  });
});
