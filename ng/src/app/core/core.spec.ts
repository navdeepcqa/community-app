import { HttpErrorResponse, HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { computeApiConfig, parseQueryParameters } from './api-config';
import { ApiErrorStore, errorFields, mapApiError } from './api-errors';
import { apiInterceptor } from './api.interceptor';
import { AppEvents } from './app-events.service';
import { BlockUiService } from './block-ui.service';
import { NavigationService } from './navigation.service';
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
  let go: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    go = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        { provide: NavigationService, useValue: { go } },
      ],
    });
    TestBed.inject(SessionService).setAuthorization('abc');
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('prefixes the API host and adds tenant, auth and content-type headers; drives the loading overlay', () => {
    const blockUi = TestBed.inject(BlockUiService);
    http.get('/fineract-provider/api/v1/offices').subscribe();
    expect(blockUi.active()).toBe(true);
    const req = ctrl.expectOne((r) => r.url.endsWith('/fineract-provider/api/v1/offices'));
    expect(req.request.url).toMatch(/^https:\/\//);
    expect(req.request.headers.get('Fineract-Platform-TenantId')).toBe('default');
    expect(req.request.headers.get('Authorization')).toBe('Basic abc');
    expect(req.request.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    req.flush([]);
    expect(blockUi.active()).toBe(false);
  });

  it('sends the two-factor token header once set, and no credentials after sign-out', () => {
    const session = TestBed.inject(SessionService);
    session.setTwoFactorAccessToken('t');
    http.get('/fineract-provider/api/v1/offices').subscribe();
    const req = ctrl.expectOne(() => true);
    expect(req.request.headers.get('Fineract-Platform-TFA-Token')).toBe('t');
    req.flush([]);
    session.cancelAuthorization();
    http.get('/fineract-provider/api/v1/offices').subscribe();
    const req2 = ctrl.expectOne(() => true);
    expect(req2.request.headers.has('Authorization')).toBe(false);
    expect(req2.request.headers.has('Fineract-Platform-TFA-Token')).toBe(false);
    req2.flush([]);
  });

  it('leaves non-API requests untouched', () => {
    http.get('global-translations/locale-en.json').subscribe();
    const req = ctrl.expectOne('global-translations/locale-en.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('publishes API errors to the store and marks the field; a later success clears them', () => {
    const input = document.createElement('input');
    input.id = 'name';
    document.body.appendChild(input);
    http.post('/fineract-provider/api/v1/offices', {}).subscribe({ error: () => undefined });
    ctrl
      .expectOne(() => true)
      .flush({ errors: [{ parameterName: 'name', userMessageGlobalisationCode: 'x' }] }, { status: 400, statusText: 'Bad Request' });
    const store = TestBed.inject(ApiErrorStore);
    expect(store.state().details[0][0].code).toBe('x');
    expect(store.state().details[0][0].field).toBe('name');
    expect(input.classList.contains('validationerror')).toBe(true);
    http.get('/fineract-provider/api/v1/offices').subscribe();
    ctrl.expectOne(() => true).flush([]);
    expect(store.state().details).toEqual([]);
    expect(input.classList.contains('validationerror')).toBe(false);
    input.remove();
  });

  it('redirects writes that return a maker-checker commandId', () => {
    http.post('/fineract-provider/api/v1/offices', {}).subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 42 });
    expect(go).toHaveBeenCalledWith('/viewMakerCheckerTask/42');
  });

  it('does not redirect GETs or maker-checker actions', () => {
    http.get('/fineract-provider/api/v1/offices').subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 1 });
    http.post('/fineract-provider/api/v1/makercheckers/1', {}).subscribe();
    ctrl.expectOne(() => true).flush({ commandId: 1 });
    expect(go).not.toHaveBeenCalled();
  });
});

describe('SessionService (BR-2)', () => {
  beforeEach(() => localStorage.clear());

  it('sign-in stores sessionData and sets the header; renew-password only the header; sign-out clears both', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const session = TestBed.inject(SessionService);
    const started = session.start({ userId: 1, username: 'mifos', base64EncodedAuthenticationKey: 'k', permissions: ['ALL_FUNCTIONS'] });
    expect(started?.user?.name).toBe('mifos');
    expect(JSON.parse(localStorage.getItem('sessionData')!)).toEqual({ userId: 1, authenticationKey: 'k', userPermissions: ['ALL_FUNCTIONS'] });
    expect(session.authorizationHeader()).toBe('Basic k');
    expect(session.clear()).toEqual({});
    expect(localStorage.getItem('sessionData')).toBeNull();
    expect(session.authorizationHeader()).toBeNull();
    expect(session.start({ userId: 2, base64EncodedAuthenticationKey: 'r', shouldRenewPassword: true })).toBeUndefined();
    expect(session.authorizationHeader()).toBe('Basic r');
    expect(localStorage.getItem('sessionData')).toBeNull();
  });

  it('restores a stored session: header first, then GET /users/:id with the stored permissions', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    localStorage.setItem('sessionData', JSON.stringify({ userId: 3, authenticationKey: 'xyz', userPermissions: ['P'] }));
    const session = TestBed.inject(SessionService);
    let restored: unknown;
    session.restore((s) => (restored = s));
    expect(session.authorizationHeader()).toBe('Basic xyz');
    TestBed.inject(HttpTestingController).expectOne('/fineract-provider/api/v1/users/3').flush({ username: 'u', userId: 3 });
    expect((restored as { user: { userPermissions: string[] } }).user.userPermissions).toEqual(['P']);
  });

  it('returns null when signed out, and an empty session when nothing is stored', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const session = TestBed.inject(SessionService);
    expect(session.authorizationHeader()).toBeNull();
    let restored: unknown;
    session.restore((s) => (restored = s));
    expect(restored).toEqual({});
  });
});

describe('AppEvents', () => {
  it('calls the listeners synchronously in order with the event arguments, until they unsubscribe', () => {
    const events = TestBed.inject(AppEvents);
    const seen: unknown[] = [];
    const off = events.on('UserAuthenticationFailureEvent', (data, status) => seen.push([data, status]));
    events.on('UserAuthenticationFailureEvent', () => seen.push('second'));
    events.emit('UserAuthenticationFailureEvent', { x: 1 }, 401);
    off();
    events.emit('UserAuthenticationFailureEvent', null, 0);
    expect(seen).toEqual([[{ x: 1 }, 401], 'second', 'second']);
  });
});

describe('LegacyFilesTranslateLoader (BR-5)', () => {
  it('loads global-translations/locale-<code>.json', async () => {
    const { LegacyFilesTranslateLoader } = await import('./i18n');
    TestBed.configureTestingModule({ providers: [LegacyFilesTranslateLoader, provideHttpClient(), provideHttpClientTesting()] });
    let result: unknown;
    TestBed.inject(LegacyFilesTranslateLoader).getTranslation('fr').subscribe((t) => (result = t));
    TestBed.inject(HttpTestingController).expectOne('global-translations/locale-fr.json').flush({ 'label.a': 'A' });
    expect(result).toEqual({ 'label.a': 'A' });
  });
});
