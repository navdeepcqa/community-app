import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';
import { LegacyBridgeService } from './core/legacy-bridge.service';
import {
  barData,
  countsFor,
  frequentActivities,
  lastDays,
  lastMonths,
  lastWeeks,
  recentActivities,
  renderableRecents,
  RichDashboardComponent,
} from './features/dashboard/rich-dashboard.component';
import { LegacyChartComponent } from './features/dashboard/legacy-chart.component';
import { searchRoute, SEARCH_PARAMS } from './features/home/expert-search';
import { HomeComponent } from './features/home/home.component';
import { HelpComponent, HELP_SHORTCUTS } from './features/help/help.component';
import { LoginRouteComponent } from './features/login/login-route.component';
import { NavOfficesComponent } from './features/navigation/nav-offices.component';
import { NotificationsComponent, OBJECT_TYPE_URLS } from './features/notifications/notifications.component';
import { ChangePasswordComponent, ProfileComponent } from './features/profile/profile.component';
import {
  TasksComponent,
  batchRequests,
  groupByOffice,
  officesWithPendingLoans,
  pendingClient,
  selectedIds,
  waitingForDisbursal,
} from './features/tasks/tasks.component';
import { LoginFormComponent, LoginResetPasswordComponent, LoginState } from './login/login.components';
import { LegacyTranslatePipe } from './shared/legacy-translate.pipe';
import { AngularNumberPipe, angularNumber, statusLookup, urlToString } from './shared/pipes';
import { ActiveModal, ModalService, highlight, typeaheadMatches } from './shared/ui-bootstrap';

const providers = () => [provideHttpClient(), provideHttpClientTesting(), provideTranslateService({ fallbackLang: 'en' }), ApiService, AuthService];

/** A fake AngularJS world for the bridge: $rootScope events, $location, $filter, scope lookups. */
function fakeLegacy(scope: Record<string, unknown> = {}) {
  const listeners: Record<string, ((...a: unknown[]) => void)[]> = {};
  const rootScope = {
    $$phase: '$digest',
    $broadcast: vi.fn((name: string, ...args: unknown[]) => (listeners[name] ?? []).forEach((l) => l({}, ...args))),
    $on: vi.fn((name: string, fn: (...a: unknown[]) => void) => {
      (listeners[name] ??= []).push(fn);
      return () => undefined;
    }),
  };
  const location = { path: vi.fn() };
  const route = { reload: vi.fn() };
  const http = { defaults: { headers: { common: {} } } };
  const httpService = { setTwoFactorAccessToken: vi.fn(), cancelAuthorization: vi.fn() };
  const filters: Record<string, (...a: unknown[]) => unknown> = {
    translate: (k: unknown) => 'T:' + k,
    number: (v: unknown) => 'N:' + v,
  };
  const services: Record<string, unknown> = {
    $rootScope: rootScope,
    $location: location,
    $route: route,
    $http: http,
    HttpService: httpService,
    $filter: (name: string) => filters[name],
  };
  const bridge = TestBed.inject(LegacyBridgeService);
  bridge.attach({ get: (n: string) => services[n] });
  vi.spyOn(bridge, 'scopeOf').mockReturnValue(scope);
  return { rootScope, location, route, httpService, bridge };
}

describe('shared S1 helpers', () => {
  it('pipes: statusLookup, urlToString, angularNumber', () => {
    expect(statusLookup('clientStatusType.active')).toBe('statusactive');
    expect(statusLookup('nope')).toBe('');
    expect(urlToString('/viewclient/12')).toBe('viewclient');
    expect(angularNumber(1234.5)).toBe('1,234.5');
    expect(angularNumber('x')).toBe('');
  });

  it('typeahead helpers: highlight and matches', () => {
    expect(highlight('create office', 'OFF')).toBe('create <strong>off</strong>ice');
    expect(highlight('a<b', '')).toBe('a&lt;b');
    expect(typeaheadMatches(SEARCH_PARAMS, 'off', (s) => s)).toEqual(['offices', 'create office', 'offices']);
  });

  it('expert search routes like the baseline switch', () => {
    expect(searchRoute('offices')).toBe('/offices');
    expect(searchRoute('Journal entry')).toBe('/home');
    expect(searchRoute(undefined)).toBe('/home');
  });

  it('legacy pipes use the legacy filters when attached', () => {
    TestBed.configureTestingModule({});
    fakeLegacy();
    TestBed.runInInjectionContext(() => {
      expect(new LegacyTranslatePipe().transform('label.x')).toBe('T:label.x');
      expect(new LegacyTranslatePipe().transform('')).toBe('');
      expect(new AngularNumberPipe().transform(5)).toBe('N:5');
    });
  });

  it('notifications map keeps the baseline object types', () => {
    expect(OBJECT_TYPE_URLS['client']).toBe('/viewclient/');
    expect(OBJECT_TYPE_URLS['fixedDeposit']).toBe('viewfixeddepositaccount/');
    expect(HELP_SHORTCUTS.length).toBe(19);
  });
});

describe('rich dashboard helpers', () => {
  it('recent and frequent activities follow RichDashboard.js', () => {
    const locs = ['/', '/home', '/offices', '/clients', '/offices', '/richdashboard', '/tasks'];
    const recents = recentActivities(locs);
    expect(recents.slice(0, 3)).toEqual(['/tasks', '/offices', '/clients']);
    expect(renderableRecents(recents)).toEqual([]); // undefined duplicates → ngRepeat:dupes in the baseline
    expect(renderableRecents(['/a', '/b'])).toEqual(['/a', '/b']);
    expect(frequentActivities(locs)[0]).toBe('/offices');
  });

  it('period labels, counts and bar data', () => {
    expect(lastDays(new Date(2026, 0, 3)).slice(0, 3)).toEqual(['2/1', '1/1', '31/12']);
    expect(lastWeeks(new Date(2026, 11, 1)).length).toBe(12);
    expect(lastMonths(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'], new Date(2026, 1, 1)).slice(0, 3)).toEqual(['b', 'a', 'l']);
    expect(countsFor(['1/1', '2/1'], ['2/1'], [{ count: 4 }], 'count')).toEqual([0, 4]);
    const bars = barData(Array.from({ length: 12 }, (_, i) => i), Array(12).fill(1), Array(12).fill(2));
    expect(bars[0].values[0]).toEqual([11, 1]);
    expect(bars[1].key).toBe('Loans Disbursed');
  });
});

describe('tasks helpers', () => {
  it('filters, grouping, selection and batch bodies', () => {
    expect(pendingClient({ active: false, status: { value: 'Pending' } })).toBe(true);
    expect(pendingClient({ active: true, status: { value: 'Active' } })).toBe(false);
    expect(waitingForDisbursal({ status: { waitingForDisbursal: true } })).toBe(true);
    expect(groupByOffice([{ officeName: 'A' }, { officeName: 'B' }, { officeName: 'A' }]).map((g) => g.clients.length)).toEqual([2, 1]);
    const offices = officesWithPendingLoans(
      [{ id: 1 }, { id: 2 }],
      [{ id: 9, clientOfficeId: 1, status: { pendingApproval: true } }, { id: 8, group: { officeId: 2 }, status: { pendingApproval: false } }],
    );
    expect(offices.map((o) => o['id'])).toEqual([1]);
    expect(selectedIds({ '3': true, '4': false, '5': true })).toEqual(['3', '5']);
    expect(batchRequests(['3'], (id) => 'loans/' + id, { a: 1 })).toEqual([{ requestId: 1, relativeUrl: 'loans/3', method: 'POST', body: '{"a":1}' }]);
  });
});

describe('AuthService (BR-2)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: providers() });
  });

  it('posts username/password, stores userData and broadcasts success', () => {
    const { rootScope } = fakeLegacy();
    TestBed.inject(AuthService).authenticate({ username: 'mifos', password: 'pw' });
    const req = TestBed.inject(HttpTestingController).expectOne('/fineract-provider/api/v1/authentication');
    expect(req.request.body).toEqual({ username: 'mifos', password: 'pw' });
    req.flush({ username: 'mifos', userId: 1 });
    expect(rootScope.$broadcast).toHaveBeenCalledWith('UserAuthenticationSuccessEvent', { username: 'mifos', userId: 1 });
    expect(localStorage.getItem('mifosX.userData')).toContain('"userId":1');
  });

  it('broadcasts failure with data and status', () => {
    const { rootScope } = fakeLegacy();
    TestBed.inject(AuthService).authenticate({ username: 'mifos', password: 'bad' });
    TestBed.inject(HttpTestingController).expectOne(() => true).flush({ e: 1 }, { status: 401, statusText: 'Unauthorized' });
    expect(rootScope.$broadcast).toHaveBeenCalledWith('UserAuthenticationFailureEvent', { e: 1 }, 401);
  });

  it('two-factor: requires OTP, reuses a remembered token, validates OTP', () => {
    const { rootScope, httpService } = fakeLegacy();
    const auth = TestBed.inject(AuthService);
    const ctrl = TestBed.inject(HttpTestingController);
    auth.authenticate({ username: 'u', password: 'p' });
    ctrl.expectOne(() => true).flush({ username: 'u', isTwoFactorAuthenticationRequired: true });
    expect(rootScope.$broadcast).toHaveBeenCalledWith('UserAuthenticationTwoFactorRequired', expect.anything());
    auth.validateOTP('123', true);
    const v = ctrl.expectOne((r) => r.url.endsWith('/twofactor/validate'));
    expect(v.request.params.get('token')).toBe('123');
    v.flush({ token: 'T', validTo: Date.now() + 9e7 });
    expect(httpService.setTwoFactorAccessToken).toHaveBeenCalledWith('T');
    expect(localStorage.getItem('mifosX.twofactor')).toContain('"T"');
    auth.authenticate({ username: 'u', password: 'p' });
    ctrl.expectOne(() => true).flush({ username: 'u', isTwoFactorAuthenticationRequired: true });
    expect(httpService.setTwoFactorAccessToken).toHaveBeenCalledTimes(2);
    auth.validateOTP('bad', false);
    ctrl.expectOne(() => true).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(rootScope.$broadcast).toHaveBeenCalledWith('TwoFactorAuthenticationFailureEvent', {}, 403);
  });
});

describe('sign-in components', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: providers() });
  });

  it('login form: labels via legacy translate, error states and two-factor flow', async () => {
    const legacy = fakeLegacy({ resetPassword: false });
    const fixture = TestBed.createComponent(LoginFormComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('label[for="uid"]')!.textContent).toContain('T:LABEL.INPUT.USERNAME');
    const state = TestBed.inject(LoginState);
    vi.spyOn(state, 'services').mockResolvedValue({
      auth: { authenticate: vi.fn(), validateOTP: vi.fn() },
      api: { get: () => ({ subscribe: (o: { next: (d: unknown) => void }) => o.next([{ name: 'email' }]) }), post: () => ({ subscribe: (o: { next: (d: unknown) => void }) => o.next({ deliveryMethod: 'email', reqestTime: 0, tokenLiveTimeInSec: 60 }) }) },
    });
    (el.querySelector('#uid') as HTMLInputElement).value = 'mifos';
    el.querySelector('#uid')!.dispatchEvent(new Event('input'));
    (el.querySelector('#login-button') as HTMLButtonElement).click();
    expect(state.load()).toBe(true);
    legacy.rootScope.$broadcast('UserAuthenticationFailureEvent', {}, 401);
    fixture.detectChanges();
    expect(state.authenticationErrorMessage()).toBe('error.login.failed');
    legacy.rootScope.$broadcast('UserAuthenticationFailureEvent', {}, 0);
    expect(state.authenticationErrorMessage()).toBe('error.connection.failed');
    legacy.rootScope.$broadcast('UserAuthenticationTwoFactorRequired', {});
    await Promise.resolve();
    await new Promise((r) => setTimeout(r));
    expect(state.deliveryMethods()).toEqual([{ name: 'email' }]);
    state.selectedDeliveryMethodName.set('email');
    state.requestOTP();
    await new Promise((r) => setTimeout(r));
    expect(state.otpRequested()).toBe(true);
    state.validateOTP();
    legacy.rootScope.$broadcast('TwoFactorAuthenticationFailureEvent', {}, 403);
    expect(state.otpErrorMessage()).toBe('error.otp.validate.invalid');
    legacy.rootScope.$broadcast('UserAuthenticationSuccessEvent', {});
    expect(state.twoFactorRequired()).toBe(false);
    expect(fixture.componentInstance.resetPassword()).toBe(false);
  });

  it('reset password: PUTs the new password then signs in again', async () => {
    const legacy = fakeLegacy({ resetPassword: true, loggedInUserId: 7 });
    const fixture = TestBed.createComponent(LoginResetPasswordComponent);
    fixture.detectChanges();
    const put = vi.fn(() => ({ subscribe: (o: { next: () => void }) => o.next() }));
    const authenticate = vi.fn();
    vi.spyOn(TestBed.inject(LoginState), 'services').mockResolvedValue({ api: { put }, auth: { authenticate } });
    const el: HTMLElement = fixture.nativeElement;
    (el.querySelector('#password') as HTMLInputElement).value = 'new';
    el.querySelector('#password')!.dispatchEvent(new Event('input'));
    (el.querySelector('#repeatPassword') as HTMLInputElement).value = 'new';
    el.querySelector('#repeatPassword')!.dispatchEvent(new Event('input'));
    (el.querySelector('#updatepassword-button') as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r));
    expect(put).toHaveBeenCalledWith('users/7', { password: 'new', repeatPassword: 'new' });
    expect(legacy.httpService.cancelAuthorization).toHaveBeenCalled();
    expect(authenticate).toHaveBeenCalled();
  });

  it('#/login route form signs in and shows the translated error', () => {
    const legacy = fakeLegacy();
    const fixture = TestBed.createComponent(LoginRouteComponent);
    fixture.detectChanges();
    const auth = TestBed.inject(AuthService);
    const spy = vi.spyOn(auth, 'authenticate').mockImplementation(() => undefined);
    (fixture.nativeElement.querySelector('#loginButton') as HTMLButtonElement).click();
    expect(spy).toHaveBeenCalled();
    legacy.rootScope.$broadcast('UserAuthenticationFailureEvent', {}, 401);
    fixture.detectChanges();
    expect(fixture.componentInstance.authenticationErrorMessage()).toBe('error.login.failed');
    legacy.rootScope.$broadcast('UserAuthenticationSuccessEvent', {});
    fixture.destroy();
  });
});

describe('screens', () => {
  let ctrl: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mifosX.userPermissions', JSON.stringify(['ALL_FUNCTIONS']));
    TestBed.configureTestingModule({ providers: providers() });
    ctrl = TestBed.inject(HttpTestingController);
  });

  it('home: signed-out card, role page and activity search', () => {
    const scope: Record<string, unknown> = {};
    const legacy = fakeLegacy(scope);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('label.youneedtologintoaccessthisarea');
    scope['currentSession'] = { user: { name: 'mifos', getHomePageIdentifier: () => 'superuser' } };
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('mifos');
    expect(fixture.nativeElement.querySelector('#expert')).not.toBeNull();
    fixture.componentInstance.search('offices');
    expect(legacy.location.path).toHaveBeenCalledWith('/offices');
    fixture.componentInstance.switchToDashboard();
    expect(legacy.location.path).toHaveBeenCalledWith('/richdashboard');
    scope['currentSession'] = { user: { name: 'x', getHomePageIdentifier: () => 'branchmanager' } };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#expert')).toBeNull();
  });

  it('help lists the shortcuts', () => {
    const fixture = TestBed.createComponent(HelpComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('tr').length).toBe(19);
  });

  it('notifications: first page, next page and navigation', () => {
    const legacy = fakeLegacy();
    const fixture = TestBed.createComponent(NotificationsComponent);
    fixture.detectChanges();
    ctrl.expectOne((r) => r.url.endsWith('/notifications') && r.params.get('offset') === '0').flush({
      totalFilteredRecords: 20,
      pageItems: [{ content: 'c1', objectType: 'client', objectId: 3, isRead: false }],
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tr.new-notification')).not.toBeNull();
    expect(localStorage.getItem('mifosX.notifications')).toContain('c1');
    fixture.componentInstance.getResultsPage(2);
    ctrl.expectOne((r) => r.params.get('offset') === '15').flush({ pageItems: [] });
    fixture.componentInstance.navigateToAction({ objectType: 'client', objectId: 3 });
    expect(legacy.location.path).toHaveBeenCalledWith('/viewclient/3');
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fixture.componentInstance.navigateToAction({});
    expect(err).toHaveBeenCalled();
    fixture.componentInstance.navigateToAction({ objectType: 'unknown' });
  });

  it('profile: user details and the change-password dialog', async () => {
    localStorage.setItem('mifosX.userData', JSON.stringify({ userId: 1, username: 'mifos', authenticated: true, roles: [{ name: 'Super user', description: 'd' }] }));
    const scope: Record<string, unknown> = { optlang: { name: 'English' }, logout: vi.fn() };
    fakeLegacy(scope);
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    ctrl.expectOne('/fineract-provider/api/v1/users/1').flush({ email: 'a@b' });
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Authenticated');
    expect(text).toContain('English');
    expect(text).toContain('Super user');
    fixture.componentInstance.updatePassword();
    const modal = document.querySelector('.modal.in mifos-change-password') as HTMLElement;
    expect(modal).not.toBeNull();
    (modal.querySelector('#password') as HTMLInputElement).value = 'n';
    modal.querySelector('#password')!.dispatchEvent(new Event('input'));
    (modal.querySelectorAll('button')[1] as HTMLButtonElement).click();
    ctrl.expectOne((r) => r.method === 'PUT').flush({ resourceId: 1 });
    expect(document.querySelector('.modal.in')).toBeNull();
    expect(scope['logout']).toHaveBeenCalled();
  });

  it('modal service: Esc and backdrop click dismiss', () => {
    @Component({ standalone: true, template: '<p class="m">x</p>' })
    class Dummy {
      readonly modal = TestBed.inject(ActiveModal, null);
    }
    const modals = TestBed.inject(ModalService);
    const ref = modals.open(Dummy);
    expect(document.body.classList.contains('modal-open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.querySelector('.modal.in')).toBeNull();
    void ref;
    modals.open(Dummy);
    (document.querySelector('.modal.in') as HTMLElement).click();
    expect(document.querySelector('.modal.in')).toBeNull();
  });

  it('nav offices: office → officer → center → group → client drill-down', () => {
    fakeLegacy();
    const fixture = TestBed.createComponent(NavOfficesComponent);
    fixture.detectChanges();
    ctrl.expectOne('/fineract-provider/api/v1/offices/0').flush({}, { status: 404, statusText: 'NF' });
    ctrl.expectOne('/fineract-provider/api/v1/offices').flush([{ id: 1, name: 'Head Office' }]);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    c.officeSelected(1, 'Head Office');
    ctrl.expectOne('/fineract-provider/api/v1/offices/1').flush({ id: 1, name: 'Head Office', openingDate: [2009, 1, 1] });
    ctrl.expectOne((r) => r.url.endsWith('/staff')).flush([{ id: 5, displayName: 'Officer' }]);
    expect(c.collapsed().officer).toBe(false);
    c.staffSelected(5, 'Officer');
    ctrl.expectOne((r) => r.url.endsWith('/staff/5')).flush({ officeName: 'Head Office' });
    ctrl.expectOne((r) => r.url.endsWith('/GroupNamesByStaff')).flush([{ id: 9, name: 'Center' }]);
    c.centerSelected(9, 'Center');
    ctrl.expectOne((r) => r.url.endsWith('/centers/9')).flush({ id: 9, groupMembers: [{ id: 11, name: 'G' }] });
    ctrl.expectOne((r) => r.url.endsWith('/centers/9/accounts')).flush({ loanAccounts: [{ productName: 'L', status: { code: 'loanStatusType.active' } }] });
    ctrl.expectOne((r) => r.url.endsWith('/GroupSummaryCounts')).flush([{ activeClients: 2 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Center');
    c.groupSelected(11, 'G');
    ctrl.expectOne((r) => r.url.endsWith('/groups/11')).flush({ id: 11, clientMembers: [{ id: 21, displayName: 'C' }] });
    ctrl.expectOne((r) => r.url.endsWith('/groups/11/accounts')).flush({});
    c.clientSelected(21, 'C');
    ctrl.expectOne((r) => r.url.endsWith('/clients/21')).flush({ id: 21, firstname: 'C', groups: [{ name: 'G' }] });
    ctrl.expectOne((r) => r.url.endsWith('/clients/21/accounts')).flush({ savingsAccounts: [{ productName: 'S' }] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('S');
    c.toggle('office');
    expect(c.collapsed().office).toBe(false);
    c.clientHeaderClicked();
    expect(c.count('')).toBe(0);
    expect(c.count(undefined)).toBe('');
  });

  it('tasks: loads every tab, searches, approves and opens dialogs', async () => {
    const legacy = fakeLegacy();
    localStorage.setItem('mifosX.Language', JSON.stringify({ code: 'en' }));
    const fixture = TestBed.createComponent(TasksComponent);
    fixture.detectChanges();
    ctrl.expectOne((r) => r.url.endsWith('/rescheduleloans')).flush([{ id: 4, loanId: 2 }]);
    ctrl.expectOne((r) => r.url.endsWith('/makercheckers/searchtemplate')).flush({ appUsers: [{ id: 2, username: 'mifos' }], actionNames: ['CREATE'], entityNames: ['CLIENT'] });
    ctrl.expectOne((r) => r.url.endsWith('/makercheckers') && r.params.keys().length === 0).flush([{ id: 1, maker: 'mifos' }]);
    ctrl.expectOne((r) => r.url.endsWith('/offices')).flush([{ id: 1, name: 'Head Office' }]);
    ctrl.expectOne((r) => r.url.endsWith('/loans')).flush({ pageItems: [{ id: 3, clientOfficeId: 1, principal: 1000, status: { pendingApproval: true, waitingForDisbursal: false } }] });
    ctrl.expectOne((r) => r.url.endsWith('/clients')).flush({ pageItems: [{ id: 7, officeName: 'Head Office', active: false, status: { value: 'Pending' } }] });
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.loanOffices().length).toBe(1);
    c.toggleAll(c.checkData, c.searchData()!);
    expect(c.allChecked(c.checkData, c.searchData()!)).toBe(true);
    c.viewUser({ id: 2 });
    c.formData['action'] = 'CREATE';
    c.search();
    const s = ctrl.expectOne((r) => r.url.endsWith('/makercheckers') && r.params.get('makerId') === '2');
    expect(s.request.params.get('actionName')).toBe('CREATE');
    s.flush([]);
    c.checkData = { '1': true };
    c.approveOrRejectChecker('approve');
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    ctrl.expectOne((r) => r.url.endsWith('/makercheckers/1') && r.params.get('command') === 'approve').flush({});
    ctrl.expectOne((r) => r.url.endsWith('/makercheckers')).flush([]);
    c.checkData = { '1': true };
    c.deleteChecker();
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    ctrl.expectOne((r) => r.method === 'DELETE').flush({});
    ctrl.expectOne((r) => r.url.endsWith('/makercheckers')).flush([]);
    c.loanTemplate = { '3': true };
    c.approveLoan();
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    const batch = ctrl.expectOne((r) => r.url.endsWith('/batches'));
    expect(batch.request.body[0].relativeUrl).toBe('loans/3?command=approve');
    batch.flush([{ body: JSON.stringify({ loanId: 3 }) }]);
    expect(legacy.route.reload).toHaveBeenCalled();
    ctrl.match(() => true).forEach((r) => r.flush([]));
    c.loanDisbursalTemplate = { '3': true };
    c.disburseLoan();
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    ctrl.match((r) => r.url.endsWith('/batches')).forEach((r) => r.flush([]));
    c.rescheduleChecks = { '4': true };
    c.approveBulkLoanReschedule();
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    ctrl.match((r) => r.url.endsWith('/batches')).forEach((r) => r.flush([]));
    c.approveData = { '7': true };
    c.approveClient();
    (document.querySelectorAll('.modal.in button')[1] as HTMLButtonElement).click();
    const clientBatch = ctrl.expectOne((r) => r.url.endsWith('/batches'));
    expect(clientBatch.request.body[0].relativeUrl).toBe('clients/7?command=activate');
    clientBatch.flush([{}]);
    c.routeTo(1);
    c.routeToClient(7);
    expect(legacy.location.path).toHaveBeenCalledWith('viewclient/7');
    c.setPage('inbox', 2);
    expect(c.page('inbox')).toBe(2);
    fixture.destroy();
  });

  it('rich dashboard: reports, period switches and office changes', () => {
    localStorage.setItem('mifosX.Location', JSON.stringify(['/', '/offices', '/tasks']));
    const legacy = fakeLegacy();
    const fixture = TestBed.createComponent(RichDashboardComponent);
    fixture.detectChanges();
    const flushAll = (data: object) => ctrl.match(() => true).forEach((r) => r.flush(data));
    ctrl.expectOne((r) => r.url.endsWith('/groups/template')).flush({ officeOptions: [{ id: 1, name: 'Head Office' }] });
    ctrl.expectOne((r) => r.url.endsWith('/Demand_Vs_Collection')).flush([{ AmountPaid: 0, AmountDue: 0 }]);
    ctrl.expectOne((r) => r.url.endsWith('/Disbursal_Vs_Awaitingdisbursal')).flush([{ disbursedAmount: 5, amountToBeDisburse: 1 }]);
    ctrl.expectOne((r) => r.url.endsWith('/ClientTrendsByDay')).flush([{ days: [2026, 11, 30], count: 2 }]);
    ctrl.expectOne((r) => r.url.endsWith('/LoanTrendsByDay')).flush([]);
    const c = fixture.componentInstance;
    expect(c.showCollectionError()).toBe(true);
    expect(c.bars()?.length).toBe(2);
    c.getWeeklyData();
    flushAll([{ Weeks: 1, count: 1 }]);
    flushAll([]);
    expect(c.chartType()).toBe('Weeks');
    c.getMonthlyData();
    flushAll([{ Months: 'January', count: 1 }]);
    flushAll([]);
    c.getDailyData();
    flushAll([]);
    flushAll([]);
    c.getCollectionOffice('1');
    c.getDisbursementOffice('1');
    flushAll([{ AmountPaid: 1, AmountDue: 1, disbursedAmount: 1, amountToBeDisburse: 1 }]);
    c.switchToHome();
    expect(legacy.location.path).toHaveBeenCalledWith('/home');
    expect(c.disbursedScope()['data']).toBeDefined();
    fixture.destroy();
  });

  it('legacy chart wrapper compiles the directive into an isolated scope', () => {
    const compiled: string[] = [];
    const childScope = { $destroy: vi.fn() };
    const bridge = TestBed.inject(LegacyBridgeService);
    const services: Record<string, unknown> = {
      $rootScope: { $$phase: '$digest', $new: () => childScope },
      $compile: (el: unknown) => {
        compiled.push(String(el));
        return () => document.createElement('div');
      },
    };
    bridge.attach({ get: (n: string) => services[n] });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).angular = { element: (x: unknown) => (typeof x === 'string' ? x : { append: vi.fn() }) };
    const fixture = TestBed.createComponent(LegacyChartComponent);
    fixture.componentRef.setInput('markup', '<nvd3-pie-chart></nvd3-pie-chart>');
    fixture.componentRef.setInput('scopeValues', { data: [1] });
    fixture.detectChanges();
    expect(compiled[0]).toContain('nvd3-pie-chart');
    expect((childScope as Record<string, unknown>)['data']).toEqual([1]);
    fixture.componentRef.setInput('scopeValues', { data: [2] });
    fixture.detectChanges();
    fixture.destroy();
    expect(childScope.$destroy).toHaveBeenCalled();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (window as any).angular;
  });

  it('change-password dialog without logout when another user', () => {
    fakeLegacy();
    const modals = TestBed.inject(ModalService);
    let dialog: ChangePasswordComponent | null = null;
    modals.open(ChangePasswordComponent, (d) => {
      dialog = d;
      d.userId = 1;
    });
    dialog!.save();
    ctrl.expectOne(() => true).flush({ resourceId: 2 });
    expect(document.querySelector('.modal.in')).toBeNull();
  });
});
