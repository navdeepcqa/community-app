import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideTranslateService } from '@ngx-translate/core';
import { AppEvents } from '../core/app-events.service';
import { LocaleService } from '../core/locale.service';
import { SearchCriteriaService } from '../core/search-criteria.service';
import { SessionService } from '../core/session.service';
import { encodeUriSegment, hashPath, helpPageFor, isActiveRoute } from './shell.component';
import { HELP_PAGES, USER_MANUAL } from './shell-help';
import { LoggedInUser, SEARCH_SCOPES } from './shell-models';
import { ShellNotifications } from './shell-notifications.service';
import { SHORTCUTS, shortcutMatches } from './shell-shortcuts';
import { ShellState } from './shell-state.service';

const API = '/fineract-provider/api/v1';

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

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService({ fallbackLang: 'en' })],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('start-up state in storage: searchCriteria, date format, the Location history', () => {
    const criteria = TestBed.inject(SearchCriteriaService);
    expect(localStorage.getItem('mifosX.searchCriteria')).toBe('{}');
    const locale = TestBed.inject(LocaleService);
    expect(locale.df).toBe('dd MMMM yyyy');
    expect(localStorage.getItem('mifosX.dateformat')).toBe('dd MMMM yyyy');
    expect(criteria.read('templates')).toBe('');
    criteria.write('templates', 'abc');
    expect(JSON.parse(localStorage.getItem('mifosX.searchCriteria')!)).toEqual({ templates: 'abc' });
    locale.updateDf('dd/MM/yyyy');
    expect(locale.dft).toBe('dd/MM/yyyy HH:mm:ss');
    expect(localStorage.getItem('mifosX.dateformat')).toBe('dd/MM/yyyy');
    const st = TestBed.inject(ShellState);
    st.recordActivity('/home');
    expect(JSON.parse(localStorage.getItem('mifosX.Location')!)).toEqual(['/home']);
  });

  it('language: the stored language is used at start, changeLang stores it and switches translations', () => {
    localStorage.setItem('mifosX.Language', JSON.stringify({ name: 'Français', code: 'fr' }));
    const locale = TestBed.inject(LocaleService);
    locale.initLanguage();
    expect(locale.optlang.code).toBe('fr');
    http.match((r) => r.url.startsWith('angular/i18n/'));
    locale.changeLang({ name: 'Español', code: 'es' });
    expect(JSON.parse(localStorage.getItem('mifosX.Language')!)).toEqual({ name: 'Español', code: 'es' });
    expect(locale.optlang.code).toBe('es');
  });

  it('logout: OnUserPreLogout, session and headers cleared, reset flag off', () => {
    const st = TestBed.inject(ShellState);
    const session = TestBed.inject(SessionService);
    const seen: string[] = [];
    TestBed.inject(AppEvents).on('OnUserPreLogout', () => seen.push('pre-logout'));
    st.currentSession = session.start({ username: 'mifos', userId: 1, base64EncodedAuthenticationKey: 'k' });
    st.resetPassword = true;
    st.logout();
    expect(seen).toEqual(['pre-logout']);
    expect(st.currentSession).toEqual({});
    expect(st.resetPassword).toBe(false);
    expect(localStorage.getItem('sessionData')).toBeNull();
    expect(session.authorizationHeader()).toBeNull();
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
