import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, NgZone, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgTrimDirective } from '../shared/ng-trim.directive';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { currentApiConfig } from '../core/api-config';
import { AppEvents } from '../core/app-events.service';
import { BlockUiService } from '../core/block-ui.service';
import { LocaleService } from '../core/locale.service';
import { LocalStorageService } from '../core/local-storage.service';
import { SearchCriteriaService } from '../core/search-criteria.service';
import { SessionService } from '../core/session.service';
import { UiConfigService } from '../core/ui-config.service';
import { DropdownDirective, DropdownToggleDirective } from '../shared/dropdown.directive';
import { LoginFormComponent, LoginResetPasswordComponent } from '../login/login.components';
import { EmptyHrefDirective } from '../shared/empty-href.directive';
import { UppercasePipe } from '../shared/format/format.pipes';
import { HasPermissionDirective } from '../shared/has-permission.directive';
import { HELP_PAGES, HELP_REPORT_PATHS, USER_MANUAL } from './shell-help';
import { ShellIdle } from './shell-idle.service';
import { Lang, LogoConfig, SearchScope, ShellNotification, UserData } from './shell-models';
import { ShellNotifications } from './shell-notifications.service';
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
    UppercasePipe,
    HasPermissionDirective,
    EmptyHrefDirective,
    RouterOutlet,
    DropdownDirective,
    DropdownToggleDirective,
    LoginFormComponent,
    LoginResetPasswordComponent,
    NgTrimDirective,
  ],
  templateUrl: './shell.html',
})
export class ShellComponent implements OnInit {
  readonly state = inject(ShellState);
  readonly bell = inject(ShellNotifications);
  private readonly sessions = inject(SessionService);
  private readonly idle = inject(ShellIdle);
  private readonly events = inject(AppEvents);
  private readonly blockUi = inject(BlockUiService);
  private readonly locale = inject(LocaleService);
  private readonly uiConfig = inject(UiConfigService);
  private readonly searchCriteria = inject(SearchCriteriaService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly storage = inject(LocalStorageService);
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
  /** The loading overlay (an API request is running). */
  get blockUI(): boolean {
    return this.blockUi.active();
  }

  ngOnInit(): void {
    // MainController.loadSC() at start-up: the remembered list filters (an empty object is stored on first use).
    this.searchCriteria.load();
    this.destroyRef.onDestroy(() => {
      this.idle.unwatch();
      this.bell.stop();
    });
    this.loadRelease();
    this.loadLogoConfig();
    this.loadUiConfig();
    this.domReady = true;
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
            this.state.logo = {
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

  /** UIConfigService.init: read once at start-up; the screens get the same copy from UiConfigService. */
  private loadUiConfig(): void {
    this.uiConfig.load().subscribe((data) => {
      if (data) {
        this.state.response = data;
      }
    });
  }

  // ----- session -----

  setPermissions(permissions: string[]): void {
    this.storage.set('userPermissions', permissions);
    this.events.emit('permissionsChanged');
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
      this.events.on('UserAuthenticationTwoFactorRequired', (data) => {
        if (this.sessions.start(data as UserData)) {
          this.start(this.state.currentSession);
        }
      }),
      this.events.on('UserAuthenticationSuccessEvent', (data) => this.zone.run(() => this.onSignedIn(data as UserData))),
      this.events.on('UserAuthenticationSuccessEvent', () => this.zone.run(() => this.bell.onSignedIn())),
      this.events.on('eventFired', (notificationStatus) => this.bell.onApiResponse(notificationStatus)),
    ];
    this.destroyRef.onDestroy(() => offs.forEach((off) => off()));
  }

  private onSignedIn(data: UserData): void {
    this.state.authenticationFailed = false;
    this.state.resetPassword = !!data.shouldRenewPassword;
    const session = this.sessions.start(data);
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
    this.state.logout();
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
    this.locale.initLanguage();
  }

  changeLang(lang: Lang): void {
    this.locale.changeLang(lang);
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
}
