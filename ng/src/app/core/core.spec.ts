import { HttpErrorResponse, HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { computeApiConfig, parseQueryParameters } from './api-config';
import { ApiErrorStore, errorFields, mapApiError } from './api-errors';
import { apiInterceptor } from './api.interceptor';
import { LegacyBridgeService } from './legacy-bridge.service';
import { LocalStorageService, STORAGE_PREFIX } from './local-storage.service';
import { PermissionService } from './permission.service';
import { SessionService } from './session.service';

describe('api-config (BR-1)', () => {
  it('uses the page host over https and tenant default', () => {
    expect(computeApiConfig('http://localhost:9095/#/home', '')).toEqual({ host: 'https://localhost:9095', tenantId: 'default' });
  });

  it('honours ?baseApiUrl= and ?tenantIdentifier=', () => {
    const search = '?baseApiUrl=https%3A%2F%2Flocalhost%3A8443&tenantIdentifier=acme';
    expect(computeApiConfig('http://localhost:9096/' + search, search)).toEqual({ host: 'https://localhost:8443', tenantId: 'acme' });
  });

  it('forces https even when baseApiUrl is http, like the legacy code', () => {
    const search = '?baseApiUrl=http://api.example.org:8080';
    expect(computeApiConfig('http://x/', search).host).toBe('https://api.example.org:8080');
  });

  it('derives the tenant from *.mifos.io hosts', () => {
    expect(computeApiConfig('https://demo.mifos.io/', '')).toEqual({ host: 'https://demo.mifos.io', tenantId: 'default' });
    expect(computeApiConfig('https://acme.mifos.io/', '')).toEqual({ host: 'https://acme.mifos.io', tenantId: 'acme' });
  });

  it('parses query parameters like QueryParameters', () => {
    expect(parseQueryParameters('?a=1&b=x%20y')).toEqual({ a: '1', b: 'x y' });
    expect(parseQueryParameters('')).toEqual({});
  });
});

describe('LocalStorageService (BR-9)', () => {
  let storage: LocalStorageService;
  beforeEach(() => {
    localStorage.clear();
    storage = TestBed.inject(LocalStorageService);
  });

  it('uses the mifosX. prefix and JSON for objects', () => {
    storage.set('searchCriteria', { offices: 'Head' });
    expect(localStorage.getItem(STORAGE_PREFIX + 'searchCriteria')).toBe('{"offices":"Head"}');
    expect(storage.get('searchCriteria')).toEqual({ offices: 'Head' });
  });

  it('returns plain strings and treats "null" as missing', () => {
    localStorage.setItem('mifosX.dateformat', 'dd/MM/yyyy');
    expect(storage.dateFormat()).toBe('dd/MM/yyyy');
    localStorage.setItem('mifosX.x', 'null');
    expect(storage.get('x')).toBeNull();
    storage.remove('dateformat');
    expect(storage.dateFormat()).toBe('dd MMMM yyyy');
  });

  it('reads the language code with an en default', () => {
    expect(storage.languageCode()).toBe('en');
    localStorage.setItem('mifosX.Language', '{"name":"Français","code":"fr"}');
    expect(storage.languageCode()).toBe('fr');
  });
});

describe('PermissionService (BR-3)', () => {
  let permissions: PermissionService;
  const setPermissions = (list: string[]) => localStorage.setItem('mifosX.userPermissions', JSON.stringify(list));
  beforeEach(() => {
    localStorage.clear();
    permissions = TestBed.inject(PermissionService);
  });

  it('grants everything to ALL_FUNCTIONS', () => {
    setPermissions(['ALL_FUNCTIONS']);
    expect(permissions.has('CREATE_OFFICE')).toBe(true);
  });

  it('grants READ_ permissions to ALL_FUNCTIONS_READ only', () => {
    setPermissions(['ALL_FUNCTIONS_READ']);
    expect(permissions.has('READ_OFFICE')).toBe(true);
    expect(permissions.has('CREATE_OFFICE')).toBe(false);
  });

  it('checks the exact permission and supports ! negation', () => {
    setPermissions(['CREATE_OFFICE']);
    expect(permissions.isVisible(' CREATE_OFFICE ')).toBe(true);
    expect(permissions.isVisible('!CREATE_OFFICE')).toBe(false);
    expect(permissions.isVisible('UPDATE_OFFICE')).toBe(false);
    expect(permissions.has('')).toBe(false);
  });

  it('denies everything without stored permissions', () => {
    expect(permissions.has('READ_OFFICE')).toBe(false);
  });
});

describe('mapApiError (BR-8)', () => {
  const err = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

  it('maps status-only failures to the legacy status text with no details', () => {
    expect(mapApiError(err(0, null), '/x')).toEqual({ status: 'No connection. Verify application is running.', details: [] });
    expect(mapApiError(err(401, null), '/x').status).toBe('Unauthorized');
    expect(mapApiError(err(405, null), '/x').status).toBe('HTTP verb not supported [405]');
    expect(mapApiError(err(500, null), '/x').status).toBe('Internal Server Error [500].');
  });

  it('maps field errors with code, field and args', () => {
    const body = {
      errors: [{ parameterName: 'name', userMessageGlobalisationCode: 'validation.msg.office.name.cannot.be.blank', args: [{ value: 'x' }] }],
    };
    const state = mapApiError(err(400, body), '/fineract-provider/api/v1/offices');
    expect(state.status).toBeNull();
    expect(state.details[0][0]).toMatchObject({ field: 'name', code: 'validation.msg.office.name.cannot.be.blank', args: { params: [{ value: 'x' }] } });
    expect(errorFields(state)).toEqual(['name']);
  });

  it('maps a global message without errors[]', () => {
    const state = mapApiError(err(403, { userMessageGlobalisationCode: 'error.msg.password.already.used' }), '/x');
    expect(state.details).toEqual([[{ code: 'error.msg.password.already.used' }]]);
  });

  it('maps batch responses one block per failed item', () => {
    const items = [{ body: JSON.stringify({ errors: [{ userMessageGlobalisationCode: 'a' }] }) }, { body: JSON.stringify({ errors: [{ userMessageGlobalisationCode: 'b' }] }) }];
    const state = mapApiError(err(400, items), '/fineract-provider/api/v1/batches');
    expect(state.details.map((d) => d[0].code)).toEqual(['a', 'b']);
  });
});

describe('apiInterceptor (BR-1, BR-2, BR-7, BR-8)', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let rootScope: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let location: any;

  beforeEach(() => {
    localStorage.clear();
    rootScope = { $$phase: '$digest', $broadcast: vi.fn(), $on: vi.fn(() => () => undefined) };
    location = { path: vi.fn() };
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiInterceptor])), provideHttpClientTesting()],
    });
    const services: Record<string, unknown> = {
      $rootScope: rootScope,
      $location: location,
      $http: { defaults: { headers: { common: { Authorization: 'Basic abc' } } } },
    };
    TestBed.inject(LegacyBridgeService).attach({ get: (name: string) => services[name] });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('prefixes the API host and adds tenant, auth and content-type headers', () => {
    http.get('/fineract-provider/api/v1/offices').subscribe();
    const req = ctrl.expectOne((r) => r.url.endsWith('/fineract-provider/api/v1/offices'));
    expect(req.request.url).toMatch(/^https:\/\//);
    expect(req.request.headers.get('Fineract-Platform-TenantId')).toBe('default');
    expect(req.request.headers.get('Authorization')).toBe('Basic abc');
    expect(req.request.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    req.flush([]);
    expect(rootScope.$broadcast).toHaveBeenCalledWith('_START_REQUEST_');
    expect(rootScope.$broadcast).toHaveBeenCalledWith('_END_REQUEST_');
  });

  it('leaves non-API requests untouched', () => {
    http.get('global-translations/locale-en.json').subscribe();
    const req = ctrl.expectOne('global-translations/locale-en.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('publishes API errors to the store and $rootScope, and marks the field', () => {
    const input = document.createElement('input');
    input.id = 'name';
    document.body.appendChild(input);
    http.post('/fineract-provider/api/v1/offices', {}).subscribe({ error: () => undefined });
    ctrl
      .expectOne(() => true)
      .flush({ errors: [{ parameterName: 'name', userMessageGlobalisationCode: 'x' }] }, { status: 400, statusText: 'Bad Request' });
    expect(TestBed.inject(ApiErrorStore).state().details[0][0].code).toBe('x');
    expect(rootScope.errorDetails[0][0].field).toBe('name');
    expect(input.classList.contains('validationerror')).toBe(true);
    input.remove();
  });

  it('redirects writes that return a maker-checker commandId', () => {
    http.post('/fineract-provider/api/v1/offices', {}).subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 42 });
    expect(location.path).toHaveBeenCalledWith('/viewMakerCheckerTask/42');
  });

  it('does not redirect GETs or maker-checker actions', () => {
    http.get('/fineract-provider/api/v1/offices').subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 1 });
    http.post('/fineract-provider/api/v1/makercheckers/1', {}).subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 1 });
    expect(location.path).not.toHaveBeenCalled();
  });
});

describe('SessionService (BR-2)', () => {
  beforeEach(() => localStorage.clear());

  it('reads the Authorization header from the legacy $http defaults', () => {
    TestBed.inject(LegacyBridgeService).attach({
      get: () => ({ defaults: { headers: { common: { Authorization: 'Basic k', 'Fineract-Platform-TFA-Token': 't' } } } }),
    });
    const session = TestBed.inject(SessionService);
    expect(session.authorizationHeader()).toBe('Basic k');
    expect(session.twoFactorHeader()).toBe('t');
  });

  it('falls back to the stored sessionData without AngularJS', () => {
    localStorage.setItem('mifosX.sessionData', JSON.stringify({ authenticationKey: 'xyz' }));
    expect(TestBed.inject(SessionService).authorizationHeader()).toBe('Basic xyz');
  });

  it('returns null when signed out', () => {
    expect(TestBed.inject(SessionService).authorizationHeader()).toBeNull();
  });
});

describe('LegacyFilesTranslateLoader (BR-5)', () => {
  it('reuses the table angular-translate already loaded', async () => {
    const { LegacyFilesTranslateLoader } = await import('./i18n');
    TestBed.configureTestingModule({ providers: [LegacyFilesTranslateLoader, provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(LegacyBridgeService).attach({ get: () => ({ getTranslationTable: () => ({ 'label.a': 'A' }) }) });
    let result: unknown;
    TestBed.inject(LegacyFilesTranslateLoader).getTranslation('en').subscribe((t) => (result = t));
    expect(result).toEqual({ 'label.a': 'A' });
  });
});
