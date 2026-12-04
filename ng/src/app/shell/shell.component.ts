import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, NgZone, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { currentApiConfig } from '../core/api-config';
import { LocalStorageService } from '../core/local-storage.service';
import { PermissionService } from '../core/permission.service';
import { DropdownDirective, DropdownToggleDirective } from '../features/savings/legacy-dropdown';
import { LoginFormComponent, LoginResetPasswordComponent } from '../login/login.components';
import { EmptyHrefDirective } from '../shared/empty-href.directive';
import { HasPermissionDirective } from '../shared/has-permission.directive';
import { NgjsPipe } from '../shared/ngjs-pipes';
import { ShellBridge, ShellScopeFacade } from './shell-bridge';
import { HELP_PAGES, HELP_REPORT_PATHS, USER_MANUAL } from './shell-help';
import { ShellIdle } from './shell-idle.service';
import { Lang, LogoConfig, SearchScope, ShellNotification, UiConfig, UserData } from './shell-models';
import { ShellNotifications } from './shell-notifications.service';
import { ShellSessionManager } from './shell-session.service';
import { SHORTCUTS, shortcutMatches } from './shell-shortcuts';
import { ShellState } from './shell-state.service';

/** AngularJS `encodeUriSegment` (how `$location.path()` wrote each path segment into the URL). */
export function encodeUriSegment(value: string): string {
  return encodeURIComponent(value)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%26/gi, '&')
    .replace(/%3D/gi, '=')
    .replace(/%2B/gi, '+');
}

/** The current route path as `$location.path()` reported it (the hash, without the query; `/` when empty). */
export function hashPath(hash: string = window.location.hash): string {
  const url = hash.replace(/^#!?/, '') || '/';
  return url.split('?')[0] || '/';
}

/** MainController.isActive(route): which top-menu entry is highlighted for the current path. */
export function isActiveRoute(route: string, path: string): boolean {
  const groups: Record<string, string[]> = {
    clients: ['/clients', '/groups', '/centers'],
    acc: ['/accounting', '/freqposting', '/accounting_coa', '/journalentry', '/accounts_closure', '/Searchtransaction', '/accounting_rules'],
    rep: ['/reports/all', '/reports/clients', '/reports/loans', '/reports/funds', '/reports/accounting', 'reports/savings'],
    admin: ['/users/', '/organization', '/system', '/products', '/global'],
  };
  const list = groups[route];
  return list ? list.includes(path) : route === path;
}

/** The help page for an address (the part after `#`), as MainController.helpf chose it. */
export function helpPageFor(whereweare: string): string {
  if (HELP_REPORT_PATHS.includes(whereweare)) {
    return HELP_PAGES[5][0];
  }
  for (let i = 0; i < HELP_PAGES.length; i++) {
    if (i != 5 && i != 10 && whereweare == HELP_PAGES[i][1]) {
      return HELP_PAGES[i][0];
    }
  }
  return USER_MANUAL;
}

/**
 * The application shell (S11: a plain Angular component; was MainController + NotificationsController on a scope):
 * login page wrapper, top navigation with hover menus, global search, notifications bell, user menu (help, profile,
 * settings, logout), left navigation, footer; session start/restore/logout, idle logout, language and date format,
 * keyboard shortcuts. Every screen renders in the `<router-outlet>`. The DOM is the legacy index.html/_topnavbar.html.
 */
@Component({
  selector: 'mifos-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    NgjsPipe,
    HasPermissionDirective,
    EmptyHrefDirective,
    RouterOutlet,
    DropdownDirective,
    DropdownToggleDirective,
    LoginFormComponent,
    LoginResetPasswordComponent,
  ],
  templateUrl: './shell.html',
})
export class ShellComponent implements OnInit {
  readonly state = inject(ShellState);
  readonly bell = inject(ShellNotifications);
  private readonly sessions = inject(ShellSessionManager);
  private readonly idle = inject(ShellIdle);
  private readonly bridge = inject(ShellBridge);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly storage = inject(LocalStorageService);
  private readonly permissions = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);

  /** Hides the start-up loader. */
  domReady = false;
  /** Mobile navbar toggle. */
  isNavCollapsed = false;
  /** Hover-opened top menus (`li.<menu>.status.isopen`). */
  readonly menuOpen: Record<string, boolean> = {};
  /** The idle watch is running. */
  started = false;
  readonly text =
    '<span>Mifos X is designed by the <a href="http://www.openmf.org/">Mifos Initiative</a>.' +
    '<a href="http://mifos.org/resources/community/"> A global community </a> that aims to speed the elimination of poverty by enabling Organizations to more effectively and efficiently deliver responsible financial services to the world’s poor and unbanked </span><br/>' +
    '<span>Sounds interesting?<a href="http://mifos.org/take-action/volunteer/"> Get involved!</a></span>';
  logo: { folder?: string; favicon?: string; bigLogo?: string; headerLogo?: string; largeLogo?: string } = {};
  /** Not-yet-rewritten screens read the shell's state as their parent scope (see shell-bridge.ts). */
  private readonly scope = this.scopeFacade();

  /** `$rootScope.blockUI` (set by apiInterceptor while API requests run). */
  get blockUI(): boolean {
    return this.bridge.blockUI();
  }

  ngOnInit(): void {
    this.bridge.publishScope(this.scope);
    this.destroyRef.onDestroy(() => {
      if (this.bridge.publishedScope() === this.scope) {
        this.bridge.publishScope(null);
      }
      this.idle.unwatch();
      this.bell.stop();
    });
    this.loadRelease();
    this.loadLogoConfig();
    this.loadUiConfig();
    this.domReady = true;
    this.bridge.exposeRootHelpers(
      (p) => this.setPermissions(p),
      (p) => this.permissions.has(p),
    );
    this.watchRoute();
    this.idle.onTimeout = () => {
      this.logout();
      this.idle.unwatch();
      this.started = false;
    };
    // Kept exactly as the legacy MainController for parity: existing ContextQA cases rely on a fresh page load landing
    // on the login form (build-s10.md §2.5); opt out with window.mifosConfig.keepSessionOnReload = true.
    const config = (window as unknown as { mifosConfig?: { keepSessionOnReload?: boolean } }).mifosConfig;
    if (!(config && config.keepSessionOnReload)) {
      window.onunload = () => {
        this.logout();
        this.idle.unwatch();
        this.started = false;
      };
    }
    this.listen();
    this.initLanguage();
    this.bindShortcuts();
    this.sessions.restore((session) => {
      this.state.currentSession = session;
      this.start(session);
      if (session.user != null && session.user.userPermissions) {
        this.setPermissions(session.user.userPermissions);
        this.storage.set('userPermissions', session.user.userPermissions);
      }
    });
  }

  // ----- start-up files -----

  private loadRelease(): void {
    this.http.get<{ version?: string; releasedate?: string }>('release.json').subscribe({
      next: (data) => {
        this.state.version = data.version;
        this.state.releasedate = data.releasedate;
      },
      error: () => undefined,
    });
  }

  private loadLogoConfig(): void {
    const tenant = currentApiConfig().tenantId;
    if (!tenant || tenant == 'default') {
      return;
    }
    this.http.get<Record<string, LogoConfig>>('scripts/config/LogoConfig.json').subscribe({
      next: (configs) => {
        for (const c of Object.values(configs ?? {})) {
          if (c.tenantIdentifier != undefined && c.tenantIdentifier == tenant && c.logofoldername) {
            this.logo = {
              folder: c.logofoldername,
              favicon: c.faviconPath,
              bigLogo: c.bigLogoPath,
              headerLogo: c.headerLogoPath,
              largeLogo: c.largeLogoPath,
            };
          }
        }
      },
      error: (e) => console.warn('Error: ', e?.error),
    });
  }

  /** UIConfigService.init: the shell keeps the configuration and caches it for the screens. */
  private loadUiConfig(): void {
    this.http.get<UiConfig>('scripts/config/UIconfig.json').subscribe({
      next: (data) => {
        this.state.response = data;
        this.bridge.cacheUiConfig(Promise.resolve(data));
      },
      error: () => undefined,
    });
  }

  // ----- session -----

  setPermissions(permissions: string[]): void {
    this.storage.set('userPermissions', permissions);
    this.bridge.broadcast('permissionsChanged');
  }

  /** `scope.start(session)`: any session object (even `{}`) starts the idle watch. */
  start(session: unknown): void {
    if (session) {
      this.idle.watch();
      this.started = true;
    }
  }

  private listen(): void {
    const offs = [
      this.bridge.on('UserAuthenticationTwoFactorRequired', (_e, data: UserData) => {
        if (this.sessions.get(data)) {
          this.start(this.state.currentSession);
        }
      }),
      this.bridge.on('UserAuthenticationSuccessEvent', (_e, data: UserData) => this.zone.run(() => this.onSignedIn(data))),
      this.bridge.on('UserAuthenticationSuccessEvent', () => this.zone.run(() => this.bell.onSignedIn())),
      this.bridge.on('eventFired', (_e, data: { notificationStatus?: string | null }) => this.bell.onApiResponse(data?.notificationStatus)),
    ];
    this.destroyRef.onDestroy(() => offs.forEach((off) => off()));
  }

  private onSignedIn(data: UserData): void {
    this.state.authenticationFailed = false;
    this.state.resetPassword = !!data.shouldRenewPassword;
    const session = this.sessions.get(data);
    if (session) {
      this.state.currentSession = session;
      this.start(session);
      if (session.user && session.user.userPermissions) {
        this.setPermissions(session.user.userPermissions);
      }
      void this.router.navigateByUrl('/home', { replaceUrl: true });
    } else {
      this.state.loggedInUserId = data.userId;
    }
  }

  logout(): void {
    this.bridge.broadcast('OnUserPreLogout');
    this.state.currentSession = this.sessions.clear();
    this.state.resetPassword = false;
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }

  // ----- route activity -----

  private watchRoute(): void {
    let last: string | null = null;
    const record = () => {
      const path = hashPath();
      if (path !== last) {
        last = path;
        this.state.recordActivity(path);
      }
    };
    record();
    const sub = this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        record();
      }
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  isActive(route: string): boolean {
    return isActiveRoute(route, hashPath());
  }

  // ----- language, search, help -----

  private initLanguage(): void {
    const stored = this.storage.get<Lang>('Language');
    const match = stored && typeof stored === 'object' ? this.state.langs.find((l) => l.code == stored.code) : undefined;
    this.state.optlang = match ?? this.state.langs[0];
    this.bridge.setLocale(this.state.optlang.code);
    this.bridge.useLanguage(this.state.optlang.code);
  }

  changeLang(lang: Lang): void {
    this.bridge.useLanguage(lang.code);
    this.storage.set('Language', lang);
    this.bridge.setLocale(lang.code);
    this.state.optlang = lang;
  }

  changeScope(scope: SearchScope): void {
    this.state.currentScope = scope;
  }

  /** The top-bar search: `#/search/<text>?exactMatch=<quoted>&resource=<scope>`. */
  search(): void {
    let searchString = this.state.searchQuery as string;
    let exactMatch = false;
    if (searchString != null) {
      searchString = searchString.replace(/(^"|"$)/g, '');
      exactMatch = searchString.localeCompare(this.state.searchQuery as string) != 0;
    }
    const path = ('/search/' + searchString).split('/').map(encodeUriSegment).join('/');
    const tree = this.router.parseUrl(path);
    tree.queryParams = { exactMatch: String(exactMatch), resource: this.state.currentScope.value };
    void this.router.navigateByUrl(tree);
  }

  helpf(): void {
    const href = window.location.href;
    const hash = href.indexOf('#');
    window.open(helpPageFor(hash >= 0 ? href.substring(hash + 1) : href));
  }

  // ----- notifications -----

  fetchItemsInNotificationTray(): void {
    this.bell.initNotificationTray();
  }

  navigateToAction(notification: ShellNotification): void {
    this.bell.navigateToAction(notification);
  }

  // ----- keyboard shortcuts -----

  private bindShortcuts(): void {
    const handler = (e: KeyboardEvent) => {
      for (const s of SHORTCUTS) {
        if (shortcutMatches(s.keys, e)) {
          setTimeout(() =>
            this.zone.run(() => {
              if (s.path) {
                void this.router.navigateByUrl(s.path);
              } else if (s.click) {
                document.getElementById(s.click)?.click();
              } else if (s.focus) {
                document.getElementById(s.focus)?.focus();
              }
            }),
          1);
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      }
    };
    this.zone.runOutsideAngular(() => document.addEventListener('keydown', handler, false));
    this.destroyRef.onDestroy(() => document.removeEventListener('keydown', handler, false));
  }

  // ----- the scope view for not-yet-rewritten screens -----

  /**
   * What LegacyScreen/admin-system/S1–S2 screens read from MainController's scope: `searchCriteria`/`saveSC`,
   * `currentSession`, `df`/`dft`/`dateformat`, `optlang`/`langs`/`changeLang`, `setDf`/`updateDf`, `logout`,
   * `resetPassword`/`loggedInUserId`, `response`, `search` (with `.query`), `searchScopes`, `activity`, `isActive`.
   * Live getters over ShellState, so the values are always current.
   */
  private scopeFacade(): ShellScopeFacade {
    const st = this.state;
    const searchFn = Object.defineProperty(() => this.search(), 'query', {
      get: () => st.searchQuery,
      set: (v: string) => (st.searchQuery = v),
      enumerable: true,
    });
    const facade: ShellScopeFacade = {};
    const live: Record<string, () => unknown> = {
      activity: () => st.activity,
      currentSession: () => st.currentSession,
      dateformat: () => st.dateformat,
      df: () => st.df,
      dft: () => st.dft,
      langs: () => st.langs,
      leftnav: () => st.leftnav,
      loggedInUserId: () => st.loggedInUserId,
      optlang: () => st.optlang,
      response: () => st.response,
      searchCriteria: () => st.searchCriteria,
      searchScopes: () => st.searchScopes,
      currentScope: () => st.currentScope,
      resetPassword: () => st.resetPassword,
      authenticationFailed: () => st.authenticationFailed,
      version: () => st.version,
      releasedate: () => st.releasedate,
      domReady: () => this.domReady,
      started: () => this.started,
      // White-label logos (LogoConfig.json): the home page reads the large logo.
      islogofoldernameconfig: () => !!this.logo.folder,
      logofoldername: () => this.logo.folder,
      isFaviconPath: () => !!this.logo.favicon,
      faviconPath: () => this.logo.favicon,
      isBigLogoPath: () => !!this.logo.bigLogo,
      bigLogoPath: () => this.logo.bigLogo,
      isHeaderLogoPath: () => !!this.logo.headerLogo,
      headerLogoPath: () => this.logo.headerLogo,
      isLargeLogoPath: () => !!this.logo.largeLogo,
      largeLogoPath: () => this.logo.largeLogo,
    };
    for (const [name, get] of Object.entries(live)) {
      Object.defineProperty(facade, name, { get, enumerable: true });
    }
    Object.assign(facade, {
      search: searchFn,
      saveSC: () => st.saveSC(),
      loadSC: () => st.loadSC(),
      setDf: () => st.setDf(),
      updateDf: (format: string) => st.updateDf(format),
      isActive: (route: string) => this.isActive(route),
      changeLang: (lang: Lang) => this.changeLang(lang),
      changeScope: (scope: SearchScope) => this.changeScope(scope),
      logout: () => this.logout(),
      helpf: () => this.helpf(),
      start: (session: unknown) => this.start(session),
    });
    return facade;
  }
}
