import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AppEvents } from '../core/app-events.service';
import { LocalStorageService } from '../core/local-storage.service';
import { LocaleService } from '../core/locale.service';
import { SessionService } from '../core/session.service';
import { Lang, SEARCH_SCOPES, SearchScope, ShellSession, UiConfig } from './shell-models';

/**
 * The application shell's own state (MainController's scope, typed): session, sign-in flags, search box, release info,
 * route history. Language and date format live in LocaleService, the remembered list filters in SearchCriteriaService.
 */
@Injectable({ providedIn: 'root' })
export class ShellState {
  private readonly storage = inject(LocalStorageService);
  private readonly locale = inject(LocaleService);
  private readonly events = inject(AppEvents);
  private readonly sessions = inject(SessionService);
  private readonly router = inject(Router);

  /** The address (path) of every route visited (`Location` key), latest last. */
  activity = '';
  activityQueue: string[] = [];

  /** `{}` when signed out, `{user}` when signed in (undefined before the session is restored). */
  currentSession: ShellSession | undefined;
  /** Sign-in answered "password expired": the reset form shows. */
  resetPassword = false;
  /** The user id of an expired-password sign-in (used by the reset form). */
  loggedInUserId: number | undefined;
  authenticationFailed = false;

  /** scripts/config/UIconfig.json (white-label options, hidden fields). */
  response: UiConfig | undefined;

  readonly searchScopes: SearchScope[] = SEARCH_SCOPES;
  currentScope: SearchScope = SEARCH_SCOPES[0];
  /** The top-bar search text (`search.query`). */
  searchQuery: string | null | undefined;

  /** White-label logos for the tenant (scripts/config/LogoConfig.json); the home page shows the large one. */
  logo: { folder?: string; favicon?: string; bigLogo?: string; headerLogo?: string; largeLogo?: string } = {};

  readonly leftnav = false;
  version: string | undefined;
  releasedate: string | undefined;

  constructor() {
    const queue = this.storage.get<string[]>('Location');
    if (Array.isArray(queue)) {
      this.activityQueue = queue;
    }
  }

  /** The languages of the user menu. */
  get langs(): Lang[] {
    return this.locale.langs;
  }

  /** The chosen language. */
  get optlang(): Lang {
    return this.locale.optlang;
  }

  /** `scope.logout()`: sign-out cleanup (OnUserPreLogout), session and headers cleared, back to the login page. */
  logout(): void {
    this.events.emit('OnUserPreLogout');
    this.currentSession = this.sessions.clear();
    this.resetPassword = false;
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }

  /** The route watcher: every path change is appended to the `Location` history. */
  recordActivity(path: string): void {
    this.activity = path;
    this.activityQueue.push(path);
    this.storage.set('Location', this.activityQueue);
  }
}
