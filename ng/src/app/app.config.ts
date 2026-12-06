import {
  ApplicationConfig,
  EnvironmentInjector,
  inject,
  NgZone,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { HttpClient, HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ActivatedRouteSnapshot,
  BaseRouteReuseStrategy,
  NavigationStart,
  provideRouter,
  Router,
  RouteReuseStrategy,
  withHashLocation,
} from '@angular/router';
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { tap } from 'rxjs';
import { buildRoutes } from './app.routes';
import { apiInterceptor } from './core/api.interceptor';
import { API_VERSION_PATH } from './core/api-config';
import { AppEvents } from './core/app-events.service';
import { LegacyFilesTranslateLoader } from './core/i18n';
import { LocaleService } from './core/locale.service';
import { LocalStorageService } from './core/local-storage.service';
import { featureProviders } from './features/feature-providers';
import { prefetchScreens, useRootFeatureInjector } from './lazy-route.component';
import { initTrailingSlashParity } from './core/trailing-slash';
import { installAnchorClickParity } from './core/anchor-click';
import { installDialogLabels } from './core/dialog-label';

/**
 * NotificationResponseHeaderProvider.js as an Angular interceptor: every API response except the notification
 * endpoints emits `eventFired` with the `X-Notification-Refresh` header (the bell refreshes on it).
 */
export const notificationRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  const events = inject(AppEvents);
  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && !req.url.includes('notifications')) {
        events.emit('eventFired', event.headers.get('X-Notification-Refresh'));
      }
    }),
  );
};

/**
 * ngRoute re-created the view (controller and scope) on every route change, even when only a parameter changed
 * (`#/loanaccount/83/repayment` → `#/loanaccount/83/close`). Angular reuses the component by default; never reuse.
 */
export class NgRouteReuseStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(_future: ActivatedRouteSnapshot, _curr: ActivatedRouteSnapshot): boolean {
    return false;
  }
}

/**
 * AuthenticationService 'OnUserPreLogout': drop the stored user data (it holds the base64 authentication key) and the
 * user's two-factor token, and invalidate the two-factor token on the server (the original app sent the literal
 * `"null"` token, since it did not keep the token in that variable).
 */
export function signOutCleanup(storage: LocalStorageService, http: HttpClient): void {
  const userData = storage.get<{ username?: string }>('userData');
  const username = userData && typeof userData === 'object' ? userData.username : undefined;
  storage.remove('userData');
  const tokens = storage.get<Record<string, unknown>>('twofactor');
  if (username && tokens && typeof tokens === 'object' && username in tokens) {
    delete tokens[username];
    storage.set('twofactor', tokens);
  }
  http.post(`${API_VERSION_PATH}/twofactor/invalidate`, '{"token": "null"}').subscribe({ error: () => undefined });
}

/** Start-up: sign-out cleanup, dialogs closed on navigation, locale and translations before the first render. */
async function startApp(): Promise<void> {
  const http = inject(HttpClient);
  const storage = inject(LocalStorageService);
  const router = inject(Router);
  const modals = inject(NgbModal);
  const env = inject(EnvironmentInjector);
  const events = inject(AppEvents);
  const locale = inject(LocaleService);

  useRootFeatureInjector();
  events.on('OnUserPreLogout', () => signOutCleanup(storage, http));

  // Fixed in S10 (build-s10.md §2.5): a dialog never outlives the page it was opened on.
  router.events.subscribe((e) => {
    if (e instanceof NavigationStart) {
      modals.dismissAll();
    }
  });

  await locale.init();
  // Bulk screen prefetch once someone is signed in (restored session, or after sign-in), not while the login form waits.
  const signedIn = localStorage.getItem('sessionData')
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const off = events.on('UserAuthenticationSuccessEvent', () => {
          off();
          resolve();
        });
      });
  prefetchScreens(env, window, signedIn);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(withInterceptors([apiInterceptor, notificationRefreshInterceptor])),
    provideTranslateService({ loader: provideTranslateLoader(LegacyFilesTranslateLoader), fallbackLang: 'en' }),
    ...featureProviders().slice(2),
    provideRouter(buildRoutes(), withHashLocation()),
    { provide: RouteReuseStrategy, useClass: NgRouteReuseStrategy },
    provideAppInitializer(startApp),
    provideAppInitializer(initTrailingSlashParity),
    provideAppInitializer(() => installAnchorClickParity()),
    // Outside the Angular zone: zone.js patches MutationObserver, so a callback inside the zone runs change detection after
    // every DOM mutation, and change detection mutates the DOM again (infinite loop while typing in a date field).
    provideAppInitializer(() => {
      inject(NgZone).runOutsideAngular(() => installDialogLabels());
    }),
  ],
};
