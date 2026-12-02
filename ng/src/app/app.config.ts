import {
  ApplicationConfig,
  ApplicationRef,
  inject,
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
import { provideTranslateLoader, provideTranslateService, TranslateService } from '@ngx-translate/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom, tap } from 'rxjs';
import { buildRoutes } from './app.routes';
import { apiInterceptor } from './core/api.interceptor';
import { API_VERSION_PATH, currentApiConfig } from './core/api-config';
import { LanguageSyncService, LegacyFilesTranslateLoader } from './core/i18n';
import { LegacyBridgeService } from './core/legacy-bridge.service';
import { LEGACY_MODELS, NativeLegacyInjector } from './core/legacy-services';
import { LocalStorageService } from './core/local-storage.service';
import { loadNgLocale } from './core/native-legacy';
import { createNativeBuiltins } from './core/native-services';
import { ResourceFactory } from './core/resource-factory.service';
import { featureProviders } from './features/feature-providers';
import { resourceShim } from './features/products/legacy-screen';
import { prefetchScreens, useRootFeatureInjector } from './lazy-route.component';
import { registerAppFilters } from './shared/ng-app-filters';
import { registerNgFilter } from './shared/ng-core-lite';
import { EnvironmentInjector } from '@angular/core';
import { initTrailingSlashParity } from './core/trailing-slash';
import { installAnchorClickParity } from './core/anchor-click';

/**
 * NotificationResponseHeaderProvider.js as an Angular interceptor: every API response except the notification
 * endpoints broadcasts `eventFired` with the `X-Notification-Refresh` header (the bell refreshes on it).
 */
export const notificationRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  const bridge = inject(LegacyBridgeService);
  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse && !req.url.includes('notifications')) {
        bridge.broadcast('eventFired', { notificationStatus: event.headers.get('X-Notification-Refresh') });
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

/** S10 start-up: native AngularJS services, app filters, locale and translations before the first render. */
async function startNative(): Promise<void> {
  const bridge = inject(LegacyBridgeService);
  const appRef = inject(ApplicationRef);
  const http = inject(HttpClient);
  const translate = inject(TranslateService);
  const storage = inject(LocalStorageService);
  const router = inject(Router);
  const rf = inject(ResourceFactory);
  const modals = inject(NgbModal);
  const env = inject(EnvironmentInjector);
  const languageSync = inject(LanguageSyncService);

  useRootFeatureInjector();
  bridge.nativeFallback = true;
  bridge.nativeTick = () => appRef.tick();
  const rootScope = bridge.nativeRootScope();
  // ResourceFactoryProvider set these on $rootScope (bulk import template links read them).
  const api = currentApiConfig();
  rootScope.hostUrl = api.host;
  rootScope.tenantIdentifier = api.tenantId;
  // The legacy controllers read mifosX.models (Langs, LoggedInUser, roleMap) as a global.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).mifosX = { models: LEGACY_MODELS };
  const builtins = createNativeBuiltins(
    {
      http,
      rootScope,
      location: bridge.nativeLocation(),
      translate,
      resourceFactory: resourceShim(rf),
      reloadRoute: () => {
        const url = router.url;
        router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => router.navigateByUrl(url));
      },
    },
    () => appRef.tick(),
  );
  bridge.nativeInjector = new NativeLegacyInjector(builtins);

  // Legacy AuthenticationService 'OnUserPreLogout' (removed with AngularJS in S10): drop the stored user data (it holds
  // the base64 authentication key) and the user's two-factor token, and invalidate the two-factor token on the server.
  bridge.on('OnUserPreLogout', () => {
    const userData = storage.get<{ username?: string }>('userData');
    const username = userData && typeof userData === 'object' ? userData.username : undefined;
    storage.remove('userData');
    const tokens = storage.get<Record<string, unknown>>('twofactor');
    if (username && tokens && typeof tokens === 'object' && username in tokens) {
      delete tokens[username];
      storage.set('twofactor', tokens);
    }
    http.post(`${API_VERSION_PATH}/twofactor/invalidate`, '{"token": "undefined"}').subscribe({ error: () => undefined });
  });

  registerAppFilters((key) => storage.get(key));
  registerNgFilter('translate', (key: unknown, params?: unknown) =>
    key === undefined || key === null || key === '' ? key : translate.instant(String(key), params as Record<string, unknown>),
  );

  // Fixed in S10 (build-s10.md §2.5): a dialog never outlives the page it was opened on.
  router.events.subscribe((e) => {
    if (e instanceof NavigationStart) {
      modals.dismissAll();
    }
  });

  const lang = storage.languageCode();
  await loadNgLocale(lang);
  await firstValueFrom(translate.use(lang)).catch(() => undefined);
  languageSync.start();
  // Bulk screen prefetch once someone is signed in (restored session, or after sign-in), not while the login form waits.
  const signedIn = localStorage.getItem('sessionData')
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const off = bridge.on('UserAuthenticationSuccessEvent', () => {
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
    provideAppInitializer(startNative),
    provideAppInitializer(initTrailingSlashParity),
    provideAppInitializer(() => installAnchorClickParity()),
  ],
};
