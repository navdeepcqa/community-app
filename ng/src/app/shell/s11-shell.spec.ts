import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ShellBridge } from './shell-bridge';
import { encodeUriSegment, hashPath, helpPageFor, isActiveRoute } from './shell.component';
import { HELP_PAGES, USER_MANUAL } from './shell-help';
import { LoggedInUser, SEARCH_SCOPES } from './shell-models';
import { ShellNotifications } from './shell-notifications.service';
import { ShellSessionManager } from './shell-session.service';
import { SHORTCUTS, shortcutMatches } from './shell-shortcuts';
import { ShellState } from './shell-state.service';

const API = '/fineract-provider/api/v1';

/** Records what the shell hands to the compatibility layer. */
class FakeBridge {
  auth: string | null = null;
  events: string[] = [];
  setAuthorization(key: string, isOauth: boolean): void {
    this.auth = (isOauth ? 'bearer ' : 'Basic ') + key;
  }
  cancelAuthorization(): void {
    this.auth = null;
  }
  broadcast(event: string): void {
    this.events.push(event);
  }
}

const key = (k: string, mods: Partial<KeyboardEvent> = {}) =>
  ({ keyCode: k.toUpperCase().charCodeAt(0), which: 0, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mods }) as KeyboardEvent;

describe('S11 shell helpers', () => {
  it('keyboard shortcuts match the exact modifier state (KeyboardManager rules)', () => {
    expect(shortcutMatches('ctrl+shift+r', key('r', { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(shortcutMatches('ctrl+shift+r', key('r', { ctrlKey: true }))).toBe(false);
    expect(shortcutMatches('ctrl+r', key('r', { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(shortcutMatches('alt+x', key('x', { altKey: true }))).toBe(true);
    expect(SHORTCUTS.find((s) => s.keys === 'ctrl+shift+r')?.path).toBe('/reports/all');
    expect(SHORTCUTS.length).toBe(19);
  });

  it('active top menu per path, like MainController.isActive', () => {
    expect(isActiveRoute('clients', '/groups')).toBe(true);
    expect(isActiveRoute('admin', '/users/')).toBe(true);
    expect(isActiveRoute('admin', '/users')).toBe(false);
    expect(isActiveRoute('rep', '/reports/savings')).toBe(false); // the legacy list has 'reports/savings' (no slash)
    expect(isActiveRoute('/home', '/home')).toBe(true);
    expect(hashPath('#/search/a?exactMatch=false')).toBe('/search/a');
    expect(hashPath('')).toBe('/');
  });

  it('help page per address', () => {
    expect(helpPageFor('/reports/all')).toBe(HELP_PAGES[5][0]);
    expect(helpPageFor('/organization')).toBe(HELP_PAGES[1][0]);
    expect(helpPageFor('/nowhere')).toBe(USER_MANUAL);
    expect(helpPageFor('')).toBe(USER_MANUAL); // entries 5 and 10 (address '') never match
  });

  it('search path segments are encoded like $location.path', () => {
    expect(encodeUriSegment('a b')).toBe('a%20b');
    expect(encodeUriSegment('x,y:z')).toBe('x,y:z');
    expect(SEARCH_SCOPES[3]).toEqual({ name: 'label.search.scope.savings', value: 'savings' });
  });

  it('LoggedInUser: name, permissions and the role home page', () => {
    const u = new LoggedInUser({ username: 'mifos', userId: 1, permissions: ['ALL_FUNCTIONS'], roles: [{ id: 2 }] });
    expect(u.name).toBe('mifos');
    expect(u.userPermissions).toEqual(['ALL_FUNCTIONS']);
    expect(u.getHomePageIdentifier()).toBe('branchmanager');
    expect(new LoggedInUser({ selectedRoles: [{ id: 9 }] }).getHomePageIdentifier()).toBe('default');
  });
});

describe('S11 shell services', () => {
  let http: HttpTestingController;
  let bridge: FakeBridge;

  beforeEach(() => {
    localStorage.clear();
    bridge = new FakeBridge();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: ShellBridge, useValue: bridge }],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('ShellState: searchCriteria, date format and the Location history in storage', () => {
    const st = TestBed.inject(ShellState);
    expect(localStorage.getItem('mifosX.searchCriteria')).toBe('{}');
    expect(st.df).toBe('dd MMMM yyyy');
    expect(st.criteria('templates')).toBe('');
    st.saveCriteria('templates', 'abc');
    expect(JSON.parse(localStorage.getItem('mifosX.searchCriteria')!)).toEqual({ templates: 'abc' });
    st.updateDf('dd/MM/yyyy');
    expect(st.dft).toBe('dd/MM/yyyy HH:mm:ss');
    st.recordActivity('/home');
    expect(JSON.parse(localStorage.getItem('mifosX.Location')!)).toEqual(['/home']);
  });

  it('ShellSessionManager: sign-in stores sessionData and sets the header; renew-password only the header; clear', () => {
    const sm = TestBed.inject(ShellSessionManager);
    const session = sm.get({ username: 'mifos', userId: 1, base64EncodedAuthenticationKey: 'k', permissions: ['P'] });
    expect(session?.user?.name).toBe('mifos');
    expect(JSON.parse(localStorage.getItem('sessionData')!)).toEqual({ userId: 1, authenticationKey: 'k', userPermissions: ['P'] });
    expect(bridge.auth).toBe('Basic k');
    expect(sm.get({ shouldRenewPassword: true, base64EncodedAuthenticationKey: 'r' })).toBeUndefined();
    expect(bridge.auth).toBe('Basic r');
    expect(sm.clear()).toEqual({});
    expect(localStorage.getItem('sessionData')).toBeNull();
    expect(bridge.auth).toBeNull();
  });

  it('ShellSessionManager.restore: GET /users/:id with the stored permissions, or an empty session', () => {
    const sm = TestBed.inject(ShellSessionManager);
    let restored: unknown;
    sm.restore((s) => (restored = s));
    expect(restored).toEqual({});
    localStorage.setItem('sessionData', JSON.stringify({ userId: 3, authenticationKey: 'k3', userPermissions: ['X'] }));
    sm.restore((s) => (restored = s));
    expect(bridge.auth).toBe('Basic k3');
    http.expectOne({ method: 'GET', url: `${API}/users/3` }).flush({ username: 'u3', userId: 3 });
    expect((restored as { user: LoggedInUser }).user.userPermissions).toEqual(['X']);
  });

  it('ShellNotifications: unread fetch merges with the stored ones; opening the tray marks them read', () => {
    const n = TestBed.inject(ShellNotifications);
    localStorage.setItem('mifosX.notifications', JSON.stringify([{ id: 1, content: 'old' }, { id: 2, content: 'two' }]));
    n.fetchUnreadNotifications();
    const req = http.expectOne((r) => r.url === `${API}/notifications` && r.params.get('isRead') === 'false');
    expect(req.request.params.get('limit')).toBe('15');
    req.flush({ pageItems: [{ id: 2, content: 'two' }] });
    expect(n.numberOfUnreadNotifications).toBe(1);
    expect(n.notifications.map((x) => x.id)).toEqual([2, 1]);
    n.initNotificationTray();
    http.expectOne({ method: 'PUT', url: `${API}/notifications` }).flush({});
    expect(n.numberOfUnreadNotifications).toBe(0);
    n.onApiResponse('true');
    http.expectOne((r) => r.params.get('isRead') === 'false').flush({ pageItems: [] });
    n.stop();
  });
});
